// Hook customizado para acessar o tema atual
import { useSelector } from 'react-redux';
import { COLORS } from '../constants/theme';

export const useTheme = () => {
  const theme = useSelector((state) => state.ui.theme);
  const colors = COLORS[theme] || COLORS.light;

  return {
    theme,
    colors,
    isDark: theme === 'dark',
  };
};

export default useTheme;
