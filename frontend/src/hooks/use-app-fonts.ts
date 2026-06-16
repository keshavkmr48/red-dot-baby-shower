import { useFonts } from 'expo-font';

export function useAppFonts() {
  return useFonts({
    PlayfairDisplay: 'https://fonts.gstatic.com/s/playfairdisplay/v37/nuFvD-vYSZviVYUb_rj3ij__anPXJzDwcbmjWBN2PKdFvUDQ.ttf',
    PlayfairDisplayItalic: 'https://fonts.gstatic.com/s/playfairdisplay/v37/nuFRD-vYSZviVYUb_rj3ij__anPXBYf9pWlMxwnbOpdPKZJv.ttf',
    DMSans: 'https://fonts.gstatic.com/s/dmsans/v15/rP2tp2ywxg089UriOZSCHBeHFl0.ttf',
    DMSansMedium: 'https://fonts.gstatic.com/s/dmsans/v15/rP2tp2ywxg089UriCZaCHBeHFl0bWmZsM7E.ttf',
    DMSansBold: 'https://fonts.gstatic.com/s/dmsans/v15/rP2tp2ywxg089UriCZOCHBeHFl0bWmZsM7E.ttf',
  });
}
