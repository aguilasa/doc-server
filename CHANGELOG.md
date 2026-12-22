# Changelog

All notable changes to doc-server are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

Write new entries under `[Unreleased]`; a release renames that section to the new version (see
"Releasing" in the README).

## [Unreleased]

## [0.2.0] — 2026-12-22

### Added

- Sidebar folders form a collapsible tree, with a filter box that narrows it by name. Folders start
  collapsed; `sidebar.collapsedSections: false` starts them open.

### Changed

- User-facing text (CLI help and messages, pagination and copy-code labels, Mermaid viewer
  controls) is now US English instead of Brazilian Portuguese, and the page is `lang="en"`.

### Fixed

- Mermaid diagrams render before docsify scrolls to the anchor in the URL, so a link to a heading
  below a diagram lands on that heading.
- The active page is highlighted in the sidebar when its link is a loose list item.
- `relativePath: true` also resolves relative paths in raw HTML written inside a `.md`
  (`<img src="images/x.jpg">`, `<a href>`), not only Markdown syntax.

## [0.1.0] — 2026-08-17

Initial release.
