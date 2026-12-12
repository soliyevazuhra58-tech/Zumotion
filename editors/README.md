# Editor support

The `vscode/` folder contains a VS Code language extension manifest, TextMate grammar and language configuration for `.zum` files. It highlights project declarations, animation syntax, scripting keywords, properties, strings, colors, durations and numeric literals.

To test locally, open `editors/vscode` as a VS Code extension project and press **F5** to launch an Extension Development Host. Package it with `vsce package` after installing `@vscode/vsce`.
