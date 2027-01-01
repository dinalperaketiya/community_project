# SUSL Library Portal

A frontend-only library portal for Sabaragamuwa University of Sri Lanka, built with Angular. Catalogue and account screens currently use sample data; sign-in is a UI preview and does not connect to an authentication service.

## Run it locally

Install Git, Node.js, and npm first. Then clone the repository and install its dependencies:

```bash
git clone https://github.com/dinalperaketiya/community_project.git
cd community_project
npm install
npm start
```

Open the local address printed in the terminal. To stop the development server, press `Ctrl+C` in that terminal.

## Team workflow: use branches

**Do not commit or push directly to `main`.** Make your changes on a separate branch and open a pull request to merge them into `main`.

Before starting a new task, update your local `main`, then create a branch for your work:

```bash
git switch main
git pull --ff-only origin main
git switch -c feature/short-task-name
```

For example:

```bash
git switch -c feature/catalogue-search
```

Save and push your work on that branch:

```bash
git add .
git commit -m "Improve catalogue search"
git push -u origin feature/catalogue-search
```

Then open GitHub and create a pull request from your branch into `main`. Ask a teammate to review it before it is merged.

### Get new `main` updates while working

If your feature branch is already in progress, fetch the latest updates and merge them into your feature branch:

```bash
git fetch origin
git switch feature/catalogue-search
git merge origin/main
```

Resolve any conflicts, commit the resolution if Git asks, then push your feature branch again. Do not switch to `main` to make project changes or push commits there.

## Build

To create a production build, run:

```bash
npm run build
```
