<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="1.0"
  xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
  xmlns:sm="http://www.sitemaps.org/schemas/sitemap/0.9">
  <xsl:output method="html" encoding="UTF-8" indent="yes" />
  <xsl:template match="/">
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>Bhoomi Blueprint · Sitemap</title>
        <style>
          :root{color-scheme:light;--forest:#173e36;--muted:#65756d;--line:#dfe5dd;--paper:#fffefa;--cream:#f5f5ef}
          *{box-sizing:border-box}body{margin:0;padding:40px 20px;background:var(--cream);color:#1b2824;font:16px/1.6 Arial,sans-serif}
          main{max-width:820px;margin:0 auto;padding:32px;background:var(--paper);border:1px solid var(--line);border-radius:14px;box-shadow:0 16px 48px #173e3612}
          .brand{color:var(--forest);font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
          h1{margin:12px 0 8px;color:var(--forest);font-size:32px}p{color:var(--muted)}
          table{width:100%;border-collapse:collapse;margin-top:24px}th,td{padding:14px 12px;text-align:left;border-bottom:1px solid var(--line)}th{color:var(--muted);font-size:12px;text-transform:uppercase;letter-spacing:.07em}
          a{color:#176b54;overflow-wrap:anywhere}footer{margin-top:22px;color:var(--muted);font-size:13px}
          @media(max-width:560px){body{padding:16px 10px}main{padding:20px 15px}h1{font-size:26px}th,td{padding:11px 7px;font-size:13px}}
        </style>
      </head>
      <body>
        <main>
          <div class="brand">Bhoomi Blueprint</div>
          <h1>Site map</h1>
          <p>This page lists the public page addresses provided to search engines.</p>
          <table>
            <thead><tr><th>Page</th><th>Last updated</th></tr></thead>
            <tbody>
              <xsl:for-each select="sm:urlset/sm:url">
                <tr>
                  <td><a href="{sm:loc}"><xsl:value-of select="sm:loc" /></a></td>
                  <td><xsl:value-of select="sm:lastmod" /></td>
                </tr>
              </xsl:for-each>
            </tbody>
          </table>
          <footer>The underlying sitemap remains in XML format for search engines.</footer>
        </main>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
