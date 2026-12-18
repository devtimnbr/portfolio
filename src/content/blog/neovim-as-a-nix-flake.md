---
title: 'nix run github:devtimnbr/vimhouse: My Editor as a Nix Flake'
description: 'I moved my Neovim setup from a copied Lua config to a Nix flake built with NixVim. Plugins, language servers and formatters now come from one pinned lock file, and the whole editor starts on any machine with one command.'
metaDescription: 'My Neovim setup as a Nix flake built with NixVim: plugins, language servers and formatters pinned in one lock file, started anywhere with one command.'
author: 'Tim Neubauer'
date: '2025-12-21'
block: 928839
img: '/blog/neovim-as-a-nix-flake.webp'
imgAlt: 'Title graphic: "nix run vimhouse: my editor as a Nix flake."'
tags: ['nix', 'neovim', 'nixvim', 'dotfiles']
draft: false
---

My setup used to live in a [dotfiles repo](https://github.com/devtimnbr/dotfiles) with an install script for macOS. It did the job, but it had the usual weaknesses: the config files were copied instead of linked, nothing was pinned, and the script described the steps to a setup, not the setup itself.

The editor was the worst case. A Neovim config is not only Lua files. It also needs the right language servers, formatters, linters and Treesitter parsers, and with my old setup those came from Homebrew, npm and the plugin manager, each at whatever version was current that day.

So I rebuilt the editor as a Nix flake. The result is called [vimhouse](https://github.com/devtimnbr/vimhouse), and on any machine with Nix this starts my full Neovim, without installing anything permanently:

```bash
nix run github:devtimnbr/vimhouse
```

## NixVim in Two Sentences

[NixVim](https://github.com/nix-community/nixvim) lets you write a Neovim configuration as Nix modules. It turns them into one Neovim package that already contains the plugins and every external program they need.

Instead of a `lazy.nvim` spec and a Mason install list, a plugin is an option:

```nix
{
  plugins.gitsigns.enable = true;
  plugins.which-key.enable = true;
  plugins.oil.enable = true;
}
```

## The Flake

The flake itself is short. It uses [flake-parts](https://flake.parts) and builds the same package for Linux and macOS, on Intel and ARM:

```nix
outputs = { flake-parts, nixpkgs, nixvim, ... }@inputs:
  flake-parts.lib.mkFlake { inherit inputs; } {
    systems = [ "x86_64-linux" "aarch64-linux" "x86_64-darwin" "aarch64-darwin" ];

    flake.nixvimModules.default = import ./nvim;

    perSystem = { pkgs, system, ... }: {
      packages.default = nixvim.legacyPackages.${system}.makeNixvimWithModule {
        inherit pkgs;
        module = import ./nvim;
        extraSpecialArgs = { inherit inputs; };
      };
    };
  };
```

Two outputs matter. `packages.default` is what `nix run` starts. `nixvimModules.default` exports the configuration as a module, so another flake can import it and extend it instead of copying it.

The configuration lives in `nvim/`, split by topic: `options.nix`, `keymap.nix`, `autocmd.nix`, `filetype.nix`, and one file per plugin under `plugins/`, grouped into folders for completion, Git, LSP and Treesitter. Around 30 plugin files in total, and each one is short enough to read in a minute.

## Language Servers Without Mason

This was the part I was most curious about. In a normal Neovim setup, Mason downloads language servers into a folder in your home directory. Here, the servers are Nix packages, and enabling one is a single line:

```nix
plugins.lsp = {
  enable = true;
  servers = {
    gopls.enable = true;
    tsserver.enable = true;
    tailwindcss.enable = true;
    phpactor.enable = true;
    dockerls.enable = true;
    terraformls.enable = true;
    # ...
  };
};
```

NixVim knows which package belongs to which server and puts it on the editor's path. Nothing is installed globally, and nothing is downloaded on first start.

Formatters work the same way. [conform.nvim](https://github.com/stevearc/conform.nvim) gets the exact binary from Nix instead of searching the `PATH`:

```nix
plugins.conform-nvim.settings = {
  formatters_by_ft = {
    go = [ "gofumpt" "golines" ];
    typescript = [ "prettier" ];
    nix = [ "nixfmt" ];
    php = [ "php_cs_fixer" ];
    blade = [ "blade-formatter" ];
  };
  formatters = {
    gofumpt.command = lib.getExe pkgs.gofumpt;
    golines.command = lib.getExe pkgs.golines;
  };
};
```

If a project has its own Prettier, I still have to think about which one runs. But "formatter not found" on a new machine is gone.

## Pinning a Single Package

Everything comes from one `flake.lock`, so all machines get the same versions until I run `nix flake update`. Sometimes one package breaks on the current nixpkgs while everything else is fine. For that case, the flake has an overlay that takes just that package from an older nixpkgs commit:

```nix
(final: prev: {
  ansible-language-server =
    let
      pinned = import (builtins.fetchTarball {
        url = "https://github.com/NixOS/nixpkgs/archive/4910b0b71543d8c62f2eaf7cf52f6f9d8ae7ce62.tar.gz";
        sha256 = "sha256:09j62ibsiifwv4i6sbr69zvw7qy1r5wn7in82pnkga1lhaf4baaw";
      }) { inherit (final) system; };
    in
    pinned.ansible-language-server;
})
```

With Homebrew, the answer to this kind of problem is usually "wait for a fix". Here it is one overlay that I can delete again later.

## Not Everything Is Declarative

One detail I kept on purpose: the colour scheme can be changed at runtime, and the last choice is stored in a small file under `~/.config`. On start, the config reads that file and falls back to a default if the scheme does not exist. That is state outside of Nix, and I am fine with that. Not every preference needs a rebuild.

The same goes for experiments. A new plugin is a new file and a `nix run .` in the local checkout, and if I do not like it, I delete the file.

## What Changed in Practice

- **A new machine is one command.** On a Mac or on a Linux server: if Nix is installed, `nix run github:devtimnbr/vimhouse` gives me the same editor with the same servers.
- **Updates are deliberate.** `nix flake update` moves everything forward at once, and if something breaks, I go back to the previous lock file.
- **The editor is a building block.** Because the flake exports a module and a package, a system configuration can simply list it as an input. That is where I want to go next: not only the editor, but whole machines described this way.

The README says it plainly: this is not the fastest or most minimal setup, just a comfortable one for daily coding. The difference from before is that "comfortable" is now written down and reproducible.
