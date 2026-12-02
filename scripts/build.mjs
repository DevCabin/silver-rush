import { build as viteBuild } from "vite";
import { build as bundle } from "esbuild";
import {readFile,writeFile} from "node:fs/promises";

await viteBuild({base:"./"});
const packed=await bundle({entryPoints:["src/main.js"],bundle:true,format:"iife",
  target:["es2022"],minify:true,write:false,outfile:"standalone.js",legalComments:"inline"});
const script=packed.outputFiles.find(f=>f.path.endsWith(".js")).text;
const css=await readFile("src/style.css","utf8");
const html=await readFile("index.html","utf8");
const icon=await readFile("public/favicon.svg","utf8");
const page=html.replace('href="/favicon.svg"','href="data:image/svg+xml,'+encodeURIComponent(icon)+'"').replace("</head>",()=>"<style>"+css+"</style></head>")
  .replace(/<script type="module" src="\/src\/main\.js"><\/script>/,
    ()=>"<script>"+script.replace(/<\/script/gi,"<\\/script")+"</script>");
await writeFile("Silver-Rush-06-Adventure-Workshop.html",page);
