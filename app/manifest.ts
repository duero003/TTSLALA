import type { MetadataRoute } from "next";
export default function manifest():MetadataRoute.Manifest{
 return {name:"TTS LALA",short_name:"TTS LALA",description:"Teka-teki silang harian yang selalu baru.",start_url:"/",display:"standalone",background_color:"#FBF7F5",theme_color:"#800020",lang:"id",icons:[{src:"/icon-192.png",sizes:"192x192",type:"image/png",purpose:"any"},{src:"/icon-512.png",sizes:"512x512",type:"image/png",purpose:"any"}]};
}
