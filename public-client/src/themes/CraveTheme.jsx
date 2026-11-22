export default function CraveTheme({ mode, header, hero, toolbar, navigation, content, footer, overlays }) {
  return <div className={`menu-app theme-crave mode-${mode}`}>
    {header}
    <main id="top" className="page-shell crave-shell">
      {hero}
      <div className="menu-discovery crave-discovery">{toolbar}{navigation}</div>
      <div className="menu-content">{content}</div>
      {footer}
    </main>
    {overlays}
  </div>
}
