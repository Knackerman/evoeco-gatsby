# Patched `decompress` compatibility package

This directory vendors `decompress` 4.2.1 as version 4.2.2 and backports the
security fixes for [GHSA-mp2f-45pm-3cg9](https://github.com/advisories/GHSA-mp2f-45pm-3cg9).

The backport follows the maintained fork's fixes for output-path containment,
link-target validation, and removal of special permission bits:

- XhmikosR/decompress@aca5aac415dc04a6fae5200e51368cff436a09dd
- XhmikosR/decompress@281cefa00cd4275c10479bc5f1abba6b14dee8bd
- XhmikosR/decompress@60b5299402e72b0b53ca2e55222e9a1ccb44afae

The local package preserves the original CommonJS API and Node.js compatibility
needed by this Gatsby 2 application's transitive dependencies.
