# Contributing to LG5 Flower Shop Orders

All five members should use the same repository and keep their work isolated on feature branches.

## Before starting

```bash
git clone https://github.com/Venkat9757/LG5-Flower-Shop-Orders.git
cd LG5-Flower-Shop-Orders
git switch main
git pull origin main
```

## Create your own branch

Use the branch assigned to your role in the README. Example:

```bash
git switch -c feature/role-1-registration
```

If the branch already exists on GitHub:

```bash
git fetch origin
git switch --track origin/feature/role-1-registration
```

## Save and push your work

```bash
git add .
git commit -m "feat: describe your change"
git push -u origin your-branch-name
```

Replace `your-branch-name` with your actual branch.

## Open a Pull Request

1. Open the repository on GitHub.
2. Select **Compare & pull request** for your branch.
3. Set the base branch to `main`.
4. Explain what you changed and how you tested it.
5. Request a review from another group member.
6. Merge after the group has checked the changes.

## Team rules

- Do not work directly on `main`.
- Do not overwrite another member's work.
- Coordinate before editing shared files such as routes or server setup.
- Do not commit `.env`, credentials, database URLs or real user data.
- Keep commits focused and use clear messages.
- Pull the latest `main` before beginning another task.

## Suggested commit message prefixes

- `feat:` new functionality
- `fix:` bug fix
- `docs:` documentation
- `test:` tests
- `chore:` setup or maintenance
