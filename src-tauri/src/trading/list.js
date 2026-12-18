(function(i,h,e,s,a,r,n,q,p){
  const g=Game,t=g.rooms[a]?.terminal,l=g.market,m=Memory,k=m._sptV1;
  if(k!=null&&(!Array.isArray(k)||k[4]!==1||k[0]===i)||g.shard.name!==h)return;
  const v=m._sptV1=[i,g.time,-99,null,1];
  if(g.time>e||!t?.my||t.id!==s||!t.isActive()||l.credits<Math.ceil(Math.round(p*1000)*n/20)/1000)return;
  v[2]=l.createOrder({type:q,roomName:a,resourceType:r,totalAmount:n,price:p})
})
