(() => {
  'use strict';
  // Orthographic mesh silhouettes along the NW scene key, softened offline.
  // Shared world root/width with scenery; camera parallax never moves a shadow.
  const cells={"Moonveil_Maple":[0,-0.38372,-0.31231,1.49681],"Silvermist_Pine":[1,-0.27208,-0.22071,1.46402],"Starblossom_Bush":[2,-0.40824,-0.33357,1.21597],"Willow":[3,-0.21802,-0.68911,1.37107],"Birch":[4,-0.20615,-0.21042,1.61794],"Berry_Bush":[5,-0.52295,-0.46838,1.23677],"Leafy_Bush":[6,-0.4134,-0.38303,1.3654],"Fern":[7,-0.45347,-0.4806,1.11744],"Grass_Tufts":[8,-0.48057,-0.33733,1.46297],"Mushroom":[9,-0.29661,-0.47898,1.31133],"Moonveil_Maple_Original_Colors":[10,-0.38372,-0.31231,1.49681],"Silvermist_Pine_Original_Colors":[11,-0.27208,-0.22071,1.46402],"Sleepy_Mushrooms":[12,-0.2372,-0.52092,0.88224],"Floating_Seed_Puffs":[13,-0.19185,-0.26955,0.49493],"Moonbell_Flowers":[14,-0.21583,-0.36417,0.71216],"Moonwash_Pebble":[15,-0.57899,-0.48938,1.28001],"Silverstream_Slate":[16,-0.61401,-0.38193,1.23851],"Mossveil_Boulder":[17,-0.48412,-0.48166,1.53984],"Duskstone_Spire":[18,-0.35274,-0.39495,1.88828],"Amethyst_Geode":[19,-0.60645,-0.48423,1.40355],"Silverwater_Scatter":[20,-0.62306,-0.3664,1.21662],"Starfall_Outcrop":[21,-0.62108,-0.54637,1.45293]};
  const stride=144, columns=6;
  let sheet=null;
  function paint(c, props, x, y, w, h) {
    if(!sheet) {
      sheet=new Image();
      sheet.decoding='async';
      sheet.src=new URL('scenery-cast-shadows.webp',document.currentScript?.src||scriptURL).href;
    }
    if(!sheet.complete||!sheet.naturalWidth)return false;
    for(const {name,x:px,y:py,width} of props) {
      const row=cells[name];
      if(!row||width<=0)continue;
      const [slot,left,top,extent]=row;
      const a=px+left*width,b=py+top*width,s=extent*width;
      if(a+s<x||a>x+w||b+s<y||b>y+h)continue;
      c.drawImage(sheet,slot%columns*stride,Math.floor(slot/columns)*stride,stride,stride,a,b,s,s);
    }
    return true;
  }
  const scriptURL=document.currentScript.src;
  window.stardustCastShadows=Object.freeze({paint});
})();
