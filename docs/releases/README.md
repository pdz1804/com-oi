# Release notes

Every release has its notes here, one file per version: `v<version>.md`, matching `version` in `package.json`. Write them
in the same change that raises the version.

`pnpm check:release-notes` (also part of `pnpm check`, the pre-push hook, CI and the release workflow) fails when the
current version has no notes. The release workflow uses the file as the text of the GitHub release.

Write for players, in Vietnamese, not for developers:

```markdown
# Cơm Ơi! v1.2.3

One or two sentences: what this release is about.

## Món mới

- What can be cooked now.

## Đã sửa

- What was wrong, as the player saw it, and what happens now.

## Còn hạn chế

- What still does not work, and any way around it.
```

Leave out headings without items. Use one `- ` line per change and do not wrap lines: a GitHub release page shows every
line break. Write no TODO or TBD: the check refuses them.
