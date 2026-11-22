export default function EditorialTheme({ mode, header, hero, toolbar, navigation, content, footer, overlays }) {
  return <div className={`menu-app theme-editorial mode-${mode}`}>
    {header}
    <main id="top" className="page-shell">
      {hero}<div className="menu-discovery">{toolbar}{navigation}</div><div className="menu-content">{content}</div>{footer}
    </main>
    {overlays}
  </div>
}
