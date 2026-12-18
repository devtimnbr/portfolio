---
title: 'One Script, One Repo: Setting Up a Mac from My Dotfiles'
description: 'My terminal setup used to live only on the machine I was sitting at. Now it is a small dotfiles repo with an install script: Homebrew, zsh, tmux, Neovim and a prompt, set up with one command.'
author: 'Tim Neubauer'
date: '2024-11-10'
block: 869700
img: '/blog/dotfiles-one-script-setup.webp'
imgAlt: 'Title graphic: "One script, one repo: my dotfiles."'
tags: ['dotfiles', 'macos', 'tmux', 'neovim']
draft: false
---

Until recently my development setup only existed on the laptop I was using. Aliases, the tmux config, the editor, the list of tools I install on day one: all of it had grown by hand, and none of it was written down anywhere else.

That works until you set up a second machine and spend an afternoon trying to remember what `tmx` was and why your prompt looks wrong. So I finally put everything into a [dotfiles repository](https://github.com/devtimnbr/dotfiles).

## What Is in the Repo

The structure is deliberately flat. Everything that lives in `~/.config` is in `.config/`, everything that lives in the home directory sits at the top:

```text
.
├── .config
│   ├── alacritty        # terminal, themes as a git submodule
│   ├── btop             # system monitor
│   ├── nvim             # Neovim, based on kickstart.nvim
│   ├── starship.toml    # prompt
│   └── svim             # SketchyVim for macOS text fields
├── .install-setup.sh
├── .tmux.conf
└── .zshrc
```

Nothing in it is clever. The point is that it exists in one place and can be cloned.

## The Install Script

The part I actually care about is `.install-setup.sh`. It takes a fresh Mac from "nothing installed" to "ready to work":

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/devtimnbr/dotfiles/refs/heads/main/.install-setup.sh)"
```

In order, it:

1. installs the Xcode command line tools and Homebrew, and turns off Homebrew analytics,
2. creates an SSH key if there is none, copies the public key to the clipboard and waits until I have added it to GitHub,
3. installs the CLI tools (git, gh, ripgrep, jq, go, tmux, Neovim, starship, zoxide, lazygit, btop and a few more),
4. installs the apps I use every day as casks, including terminals, browsers, editors and API clients,
5. installs the fonts, including a Nerd Font for the icons in the prompt and the editor,
6. clones the repo and copies the config files into place,
7. installs the current Node LTS.

The SSH step comes before everything that talks to GitHub with `git@` URLs. The script pauses there on purpose: adding the key in the GitHub settings is the one step I did not want to automate.

## The Shell

The `.zshrc` is mostly aliases, but a few lines do most of the work:

```bash
eval "$(starship init zsh)"
eval "$(zoxide init --cmd cd zsh)"

export MANPAGER="$(which nvim) +Man!"
setopt hist_ignore_all_dups
```

`zoxide init --cmd cd` replaces `cd` itself. `cd portfolio` jumps to the directory I visit most often that matches "portfolio", no matter where I am.

Man pages open in Neovim, which gives me search, folds and the same colours as everywhere else.

## tmux

tmux holds the setup together. The prefix is `Ctrl-a` instead of `Ctrl-b`, splits open in the current directory, and panes are resized with `hjkl`:

```bash
set -g prefix C-a
bind c new-window -c "#{pane_current_path}"
bind -r m resize-pane -Z
set-window-option -g mode-keys vi
```

Two plugins change the most. `vim-tmux-navigator` lets `Ctrl-h/j/k/l` move between tmux panes and Neovim splits as if they were the same thing. `tmux-resurrect` with `tmux-continuum` saves the sessions every 15 minutes and restores them after a restart, including what was on screen.

And one small shell function from the `.zshrc`:

```bash
tmx() { tmux attach -t "$1" || tmux new -s "$1"; }
```

`tmx portfolio` attaches to the session if it exists and creates it otherwise. One session per project, and switching projects means switching sessions.

## Neovim

For Neovim I did not build my own config from scratch. It starts from [kickstart.nvim](https://github.com/nvim-lua/kickstart.nvim), a single, well-commented `init.lua` that you are meant to read and change. That was the right starting point for me: small enough to understand completely, and it already has LSP, completion, Telescope and Treesitter set up.

My own additions go into `lua/custom/plugins/`, so I can follow upstream changes without merge conflicts.

## What Is Not Great Yet

The setup works, but I know where its limits are.

- **The files are copied, not linked.** The script copies the configs into the home directory. If I change something on the machine, the repo does not see it until I copy it back by hand. Symlinks or a tool like GNU Stow would fix that.
- **Versions are not pinned.** `brew install` takes whatever is current today. Two machines set up a month apart are not identical.
- **It only runs once.** The script is meant for a fresh machine. Running it again does not undo anything I removed from the list, and some steps simply repeat.
- **It is macOS only.** On a Linux server, none of this applies, and I still set up my shell there by hand.

All four come from the same place: the script describes the *steps* to get to a setup, not the setup itself. I would like a version where I write down what a machine should look like and a tool takes care of getting there. For now, one command and ten minutes of waiting is already a big improvement over an afternoon of remembering.
