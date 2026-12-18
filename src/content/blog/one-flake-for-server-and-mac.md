---
title: 'A Server That Forgets Everything on Reboot: My NixOS Setup with Flakes, Impermanence and sops'
description: 'My server and my Mac now come from one Nix flake. Every file is a module, the disk layout is code, the root filesystem lives in RAM, and secrets are encrypted in Git. Here is how the pieces fit together.'
metaTitle: 'My NixOS Setup: Flakes, Impermanence and sops'
metaDescription: 'One Nix flake for my server and my Mac: every file a module, the disk layout as code, the root filesystem in RAM and secrets encrypted in Git.'
author: 'Tim Neubauer'
date: '2026-03-22'
block: 941703
img: '/blog/one-flake-for-server-and-mac.webp'
imgAlt: 'Title graphic: "A server that forgets everything on reboot."'
tags: ['nix', 'nixos', 'self-hosting', 'devops']
draft: false
---

In December I [turned my editor into a Nix flake](/blog/neovim-as-a-nix-flake/). At the end I wrote that I wanted to describe whole machines the same way. In the last five weeks I did that: my server and my Mac are now built from one flake in one repository.

The server runs the things I host for myself and my projects: Git with mirrors of my GitHub repos, file sync, photos, a password manager, monitoring, a Bitcoin node and a few small services. Each of them is now a Nix file.

## Every File Is a Module

The flake follows what the Nix community calls the *dendritic pattern*. The `flake.nix` does almost nothing. It imports every file under `modules/` automatically with [import-tree](https://github.com/vic/import-tree):

```nix
outputs = inputs:
  inputs.flake-parts.lib.mkFlake { inherit inputs; } {
    systems = [ "x86_64-linux" "aarch64-linux" "x86_64-darwin" "aarch64-darwin" ];
    imports = [
      ./modules/general/flake-parts.nix
      (inputs.import-tree ./modules)
    ];
  };
```

Each file then defines one named module, for NixOS, for macOS or both. The folders only exist for me: `features/` for things like secrets and monitoring, `programs/` for tools like zsh and btop, `services/` for what the server runs, `containers/` for the services that only exist as a container image, and `hosts/` for the machines.

A host is just a list of the modules it wants:

```nix
flake.modules.nixos.hostServer = {
  imports = [
    self.modules.nixos.base
    self.modules.nixos.sops
    self.modules.nixos.impermanence
    self.modules.nixos.monitoring
    self.modules.nixos.zsh
    self.modules.nixos.gitea
    self.modules.nixos.vaultwarden
    self.modules.nixos.dca-bot
    # ...
  ];
};
```

Adding a service means adding a file and one line in this list. Removing it means deleting the line, and after the next deploy it is gone, including its systemd units and firewall rules. Nothing is left behind that I have to clean up by hand.

## The Disk Is Code Too

The server is installed with [nixos-anywhere](https://github.com/nix-community/nixos-anywhere) and [disko](https://github.com/nix-community/disko). nixos-anywhere connects to any Linux machine over SSH, boots into an installer, partitions the disk according to the disko config and installs the flake. After that, updates are a normal `nixos-rebuild switch` with `--target-host`.

The disko config is where it gets interesting:

```nix
nodev."/" = {
  fsType = "tmpfs";
  mountOptions = [ "size=25%" "mode=755" ];
};

lvm_vg.btrfs_vg.lvs.root.content = {
  type = "btrfs";
  subvolumes = {
    "/persist" = { mountpoint = "/persist"; mountOptions = [ "subvol=persist" "noatime" ]; };
    "/nix"     = { mountpoint = "/nix";     mountOptions = [ "subvol=nix" "noatime" ]; };
  };
};
```

The root filesystem is a tmpfs. It lives in RAM and is empty after every reboot. Only two things are on disk: `/nix`, where every package and the system itself live, and `/persist`.

## Impermanence: Opt In to Keeping Things

This is called [impermanence](https://github.com/nix-community/impermanence). After a reboot the system is rebuilt from the Nix store, and everything that is not explicitly listed is gone: temporary files, a config file I edited by hand while debugging, whatever an installer dropped somewhere.

What should survive has to be listed, and the impermanence module bind-mounts it from `/persist`:

```nix
environment.persistence."/persist/system" = {
  hideMounts = true;
  directories = [
    "/var/log"
    "/var/lib/nixos"
    "/var/lib/systemd/coredump"
  ] ++ cfg.directories;
  files = [
    "/etc/machine-id"
  ] ++ cfg.files;
};
```

`cfg.directories` is an option of my own, so each service module can add its own data directory right next to the service. The list of "things this server keeps" builds itself from the modules a host imports.

It sounds extreme, but it changes how I work on the server. If I fix something by hand and forget to put it into the config, the next reboot tells me.

## Secrets in Git with sops-nix

API keys, tokens and passwords are in the repo too, encrypted with [sops](https://github.com/getsops/sops). [sops-nix](https://github.com/Mic92/sops-nix) decrypts them at activation time on the server and puts each secret into a file that only the right service can read.

The server decrypts with its own SSH host key, converted to an age key. There is no extra key to copy around:

```nix
sops = {
  defaultSopsFile = ./../../secrets/main.yaml;
  age.sshKeyPaths = [ "/etc/ssh/ssh_host_ed25519_key" ];
};
```

This is where impermanence and sops met for the first time, and not in a good way. The SSH host key is created on first boot and lives in `/etc/ssh`. On a tmpfs root, `/etc/ssh` is empty again after a reboot, so the server gets a *new* host key, and the secrets are still encrypted for the old one.

The fix is two lines in the list of persistent files, and it is one of the first things I would check in any setup like this:

```nix
files = [
  "/etc/machine-id"
  "/etc/ssh/ssh_host_ed25519_key"
  "/etc/ssh/ssh_host_ed25519_key.pub"
];
```

## A Container as a Nix Module

Not everything I run is packaged in nixpkgs. My [crypto-dca-bot](https://github.com/devtimnbr/crypto-dca-bot), for example, has been published as a container image on GitHub's registry since [its v2 last November](/blog/crypto-dca-bot/). NixOS can run containers declaratively, so the bot gets a module like everything else:

```nix
flake.modules.nixos.dca-bot = { config, ... }: {
  sops.secrets."github-container-token" = { };
  sops.secrets."dca-bot" = { mode = "0400"; };

  virtualisation.oci-containers.containers.dca-bot = {
    image = "ghcr.io/devtimnbr/crypto-dca-bot:latest";
    login = {
      registry = "ghcr.io";
      username = "devtimnbr";
      passwordFile = config.sops.secrets."github-container-token".path;
    };
    autoStart = true;
    environmentFiles = [ config.sops.secrets."dca-bot".path ];
    volumes = [ "dca-bot-data:/app/data" ];
    extraOptions = [ "--cpus=1.0" "--memory=512m" ];
  };
};
```

The exchange API keys never appear in plain text in the repo or in the Nix store. They are in an encrypted file that sops-nix decrypts to a path only root can read, and Podman passes it to the container as an env file. The bot saves its schedule in `/app/data`, which is a volume, so a container update does not trigger an extra buy.

## The Mac Comes from the Same Repo

The same flake also has a macOS configuration via [nix-darwin](https://github.com/nix-darwin/nix-darwin). That part is still young. Modules like zsh and atuin already work on both systems. Others are written for NixOS and need a Darwin variant first, and the host file currently has more commented-out imports than active ones.

Still, the idea is visible: the shell, its history and the tools I want are defined once, and both machines use the same definition. The vimhouse flake from December is already an input of this flake; installing it on both machines from there is one of the next steps.

## What I Would Tell Myself Five Weeks Ago

- **Start with impermanence, not later.** Adding it to a running system means finding every piece of state after the fact. Starting with an empty root means you find it on the first reboot.
- **Persist the host key before you set up sops.** See above.
- **One module per file pays off immediately.** With import-tree, a new file is picked up automatically. Moving things between folders, splitting modules or deleting them never touches a central list.
- **Write down the install commands.** The flake describes the result, but the nixos-anywhere call and its flags are something you need exactly once and then forget.

My old dotfiles repo described the steps to a setup. This flake describes what a machine should look like, and Nix takes care of the steps. That works now, for the server at least. The Mac is next.
