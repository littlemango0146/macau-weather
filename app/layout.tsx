import './globals.css'
export const metadata={title:'澳門氣象站 · Macao Weather',description:'澳門各區實時氣象觀測、潮汐、水浸監測、空氣質素、逐小時及七日天氣預報、天氣警告。數據來自澳門地球物理氣象局。',icons:{icon:'/favicon.svg'}}
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="zh-Hant"><body>{children}</body></html>}
