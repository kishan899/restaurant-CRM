export default function MidnightTheme({ mode, header, hero, toolbar, navigation, content, footer, overlays }) {
  return <div className={`menu-app theme-midnight mode-${mode}`}>
    {header}
    <main id="top" className="page-shell midnight-shell">
      {hero}
      <section className="midnight-discovery">{toolbar}{navigation}</section>
      <div className="menu-content">{content}</div>
      {footer}
    </main>
    {overlays}
  </div>
}
