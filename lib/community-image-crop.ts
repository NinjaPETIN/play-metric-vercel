export function profileCrop(width:number,height:number,ratio:number,zoom:number,x:number,y:number){
 if(![width,height,ratio,zoom,x,y].every(Number.isFinite)||width<=0||height<=0||ratio<=0)throw Error('Dimensiones no válidas.');
 const cropWidth=Math.min(width,height*ratio)/Math.max(1,Math.min(3,zoom)),cropHeight=cropWidth/ratio;
 return {sx:(width-cropWidth)*Math.max(0,Math.min(100,x))/100,sy:(height-cropHeight)*Math.max(0,Math.min(100,y))/100,width:cropWidth,height:cropHeight};
}
