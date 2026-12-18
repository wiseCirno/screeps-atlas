(function(i,h,a,r,n,b,j,q,p,w){
  const l=Game.market,v=Memory._sptV1;
  if(Game.shard.name!==h||v?.[0]!==i||v[2]!==0||v[3])return;
  const at=v[1],buy=q==='buy';
  if(!b){
    const x=Object.values(l.orders).find(o=>o.created>=at&&o.created<=at+1&&o.roomName===a&&o.type===q&&o.resourceType===r&&o.totalAmount===n&&o.price===p);
    if(x)v[3]=x.id;
    return
  }
  const x=(buy?l.incomingTransactions:l.outgoingTransactions).find(t=>t.time>=at&&t.time<=at+1&&
    t.from===(buy?b:a)&&t.to===(buy?a:b)&&t.resourceType===r&&
    (j?t.order?.id===j&&t.order.price===p:!t.order&&t.recipient?.username===w&&t.amount===n));
  if(x)v[3]=x.amount
})
