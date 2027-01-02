// A navigation can cancel the first decode before a WebView presents it.
// Retry only the failed resource, not the entire level or save.
export async function texture(image,url){
 for(let attempt=0;attempt<3;attempt++){
  image.src=attempt?url+'?decode='+attempt:url
  try{
   await image.decode()
   if(image.naturalWidth&&image.naturalHeight)return image
  }catch(error){
   if(image.complete&&image.naturalWidth&&image.naturalHeight)return image
   if(attempt===2)throw error
  }
  await new Promise(done=>setTimeout(done,60*(1+attempt)))
 }
 throw new Error('Empty image '+url)
}
