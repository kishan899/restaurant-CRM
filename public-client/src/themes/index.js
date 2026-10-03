import BistroTheme from './BistroTheme'
import EditorialTheme from './EditorialTheme'
import MidnightTheme from './MidnightTheme'

export const menuThemes = {
  bistro: BistroTheme,
  editorial: EditorialTheme,
  midnight: MidnightTheme,
}

export const getMenuTheme = (themeName) => menuThemes[themeName] || BistroTheme
