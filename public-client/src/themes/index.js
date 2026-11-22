import BistroTheme from './BistroTheme'
import EditorialTheme from './EditorialTheme'
import MidnightTheme from './MidnightTheme'
import CraveTheme from './CraveTheme'

export const menuThemes = {
  bistro: BistroTheme,
  editorial: EditorialTheme,
  midnight: MidnightTheme,
  crave: CraveTheme,
}

export const getMenuTheme = (themeName) => menuThemes[themeName] || BistroTheme
