import { getSettings } from './data'

export const GEMINI_MODEL = 'gemini-3.5-flash-lite'
export async function askGemini<T>(prompt:string,image?:File):Promise<T>{
  const key=(await getSettings()).geminiKey?.trim(); if(!key)throw new Error('Add your Gemini API key in Settings to use photo assistance. Manual entry is ready below.')
  const parts:Array<Record<string,unknown>>=[{text:prompt}]
  if(image){const compressed=await compress(image);parts.push({inline_data:{mime_type:'image/jpeg',data:compressed}})}
  let response:Response
  try{response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(key)}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({contents:[{role:'user',parts}],generationConfig:{responseMimeType:'application/json',temperature:.2}})})}catch{throw new Error('Gemini could not be reached. Check your connection and use manual entry.')}
  const data=await response.json().catch(()=>({})) as {error?:{message?:string};candidates?:Array<{content?:{parts?:Array<{text?:string}>}} >}
  if(!response.ok)throw new Error(response.status===429?'Gemini free-tier limit reached. Try later or use manual entry.':`Gemini request failed: ${data.error?.message??response.statusText}. You can enter this manually.`)
  const text=data.candidates?.[0]?.content?.parts?.map(p=>p.text??'').join('')??''
  try{return JSON.parse(text.replace(/^```(?:json)?\s*/,'').replace(/\s*```$/,'')) as T}catch{throw new Error('Gemini returned an unreadable result. Please enter it manually.')}
}
async function compress(file:File):Promise<string>{const bitmap=await createImageBitmap(file);const scale=Math.min(1,1400/Math.max(bitmap.width,bitmap.height));const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);canvas.getContext('2d')!.drawImage(bitmap,0,0,canvas.width,canvas.height);return(canvas.toDataURL('image/jpeg',.76).split(',')[1])}
