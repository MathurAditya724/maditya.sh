import { jsxRenderer } from "hono/jsx-renderer";
import { Link, Script, ViteClient } from "vite-ssr-components/hono";
import { Layout } from "./layout";

export const renderer = jsxRenderer(({ children }, c) => (
  <Layout
    path={c.req.path}
    head={
      <>
        <ViteClient />
        <Link href="/src/style.css" rel="stylesheet" />
        <Script src="/src/client.ts" />
      </>
    }
  >
    {children}
  </Layout>
));
