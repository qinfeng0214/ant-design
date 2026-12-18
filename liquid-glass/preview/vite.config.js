import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const nm = (p) => fileURLToPath(new URL(`./node_modules/${p}`, import.meta.url));

// base 对齐 GitHub Pages 项目站：https://qinfeng0214.github.io/ant-design/
// 主题源码在 ../src，位于预览根目录外，别名保证其 react/antd 依赖解析到本目录
export default defineConfig({
  plugins: [react()],
  base: '/ant-design/',
  resolve: {
    alias: [
      { find: /^react$/, replacement: nm('react') },
      { find: /^react\/jsx-runtime$/, replacement: nm('react/jsx-runtime.js') },
      { find: /^react-dom$/, replacement: nm('react-dom') },
      { find: /^antd$/, replacement: nm('antd') },
    ],
    dedupe: ['react', 'react-dom', 'antd'],
  },
});
