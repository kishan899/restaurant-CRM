export default function EditorialTheme({ mode, header, hero, toolbar, navigation, content, footer, overlays }) {
  return <div className={`menu-app theme-editorial mode-${mode}`}>
    {header}
    <main id="top" className="page-shell editorial-shell">
      {hero}
      <div className="editorial-layout">
        <aside className="editorial-navigation"><span className="eyebrow">EXPLORE</span>{navigation}</aside>
        <section className="editorial-menu">{toolbar}<div className="menu-content">{content}</div></section>
      </div>
      {footer}
    </main>
    {overlays}
  </div>
}
