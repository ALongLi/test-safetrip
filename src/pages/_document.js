import Document, { Head, Html, Main, NextScript } from "@ctrip/nfes-next/document"
import * as React from "react"
import { createCache, extractStyle, StyleProvider } from "@ant-design/cssinjs"

const MyDocument = (props) => {
  return (
    <Html lang="en" style={{ fontSize: "22px" }} lang={props.__NEXT_DATA__.props.lang || "en"}>
      <Head>
        <meta
          name="viewport"
          content="width=device-width,initial-scale=1.0, minimum-scale=1.0, maximum-scale=1.0, user-scalable=no"
        />
        <meta content="telephone=no" name="format-detection" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta charSet="utf-8" />
        <meta name="referrer" content="no-referrer-when-downgrade" />
        <style
          dangerouslySetInnerHTML={{
            __html: `
             #__next {
              height: 100%;
            }`,
          }}
        />

        {/*<ResetStyle />*/}
        <script
          src={
            "//webresource.c-ctrip.com/code/ubt/_mubt.min.js?v=" + (props.__NEXT_DATA__.date || "")
          }></script>
        <script src="//webresint.ctripcorp.com/ares2/infosec/ifs/*/default/lab.min.js?expires=1d"></script>
        {/* <link rel="shortcut icon" href="static/favicon.png" type="image/png"></link> */}
        <link rel="icon" type="image/svg+xml" href="/static/favicon.png" />
      </Head>
      <body className="search-body">
        <Main />
        {/* <div> document </div> */}
        <NextScript />
      </body>
    </Html>
  )
}

MyDocument.getInitialProps = async (ctx) => {
  const cache = createCache()
  const originalRenderPage = ctx.renderPage
  ctx.renderPage = () =>
    originalRenderPage({
      enhanceApp: (App) => (props) =>
        (
          <StyleProvider cache={cache}>
            <App {...props} />
          </StyleProvider>
        ),
    })

  const initialProps = await Document.getInitialProps(ctx)
  const style = extractStyle(cache, true)
  return {
    ...initialProps,
    styles: (
      <>
        {initialProps.styles}
        <style dangerouslySetInnerHTML={{ __html: style }} />
      </>
    ),
  }
}

export default MyDocument
