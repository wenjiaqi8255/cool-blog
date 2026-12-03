declare module 'markdown-it-highlightjs' {
  import type MarkdownIt from 'markdown-it';

  interface Options {
    hljs?: unknown;
    auto?: boolean;
    inline?: boolean;
    code?: boolean;
  }

  const plugin: (md: MarkdownIt, options?: Options) => void;
  export default plugin;
}