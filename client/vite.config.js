import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
//
// No manual chunk groups: the bundler's own splitting already keeps the rich text editor
// (Tiptap + ProseMirror) out of the first load, as only lazily loaded pages use it. A hand-made
// group for it broke production: Tiptap's own dependencies weren't in the group, so they landed
// in RichTextEditor's chunk, the two chunks imported each other, and opening the editor crashed
// ("r is not a function"). e2e/production-build.test.js (in server/) runs the built app.
export default defineConfig({
  plugins: [react(), tailwindcss()],
})
