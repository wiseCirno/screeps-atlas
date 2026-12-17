// Return zero-based page indices, with a gap where the user can jump five pages.
export function pageWindow(index,pages){
  if(pages<=7)return Array.from({length:pages},(_,i)=>i)
  if(index<=3)return [0,1,2,3,4,null,pages-1]
  if(index>=pages-4)return [0,null,pages-5,pages-4,pages-3,pages-2,pages-1]
  return [0,null,index-1,index,index+1,null,pages-1]
}
