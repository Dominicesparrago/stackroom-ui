import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-600.css';
import '@fontsource/space-grotesk/latin-700.css';
import './style.css';
import './store.css';
import './workspace.css';
import './checkout.css';
import './focus.css';
import {Deck} from './Deck';
import {Picker} from './Picker';
import {StackArt} from './StackArt';
const examples=Array.from({length:15},(_,i)=>({id:String(i),title:['Inventory','Scheduler','Catalog'][i%3]+' '+(i+1),state:i%2?'Awaiting payment':'In review'}));
function App(){
 const [filter,setFilter]=useState('All');
 return <><header><nav><a className="brand" href="#preview"><img src="/stack.svg" width="25" height="25" alt=""/> Stackroom UI</a><a href="#cards">Cards</a><a href="#selection">Selections</a><a href="#motion">Motion</a></nav></header>
 <main id="preview"><h1>Interaction preview</h1><p>Local design examples only. No live orders or payments.</p>
 <section id="cards"><h2>Orders</h2><label>Filter orders<Picker title="Filter orders" value={filter} onChange={e=>setFilter(e.target.value)}>{['All','In review','Awaiting payment'].map(v=><option key={v}>{v}</option>)}</Picker></label>
 <Deck key={filter} items={examples.filter(x=>filter==='All'||x.state===filter)} label="Orders" summary={x=>({title:x.title,state:x.state,meta:'Example order',detail:'Reference '+x.id})}>{x=><article><h2>{x.title}</h2><p>Status · {x.state}</p><p>Order details and message controls belong here.</p></article>}</Deck></section>
 <section id="selection"><h2>Selection controls</h2><Picker title="Visual style" defaultValue="Minimal">{['Minimal','Corporate','Dark'].map(x=><option key={x}>{x}</option>)}</Picker></section>
 <section id="motion" className="access"><h2>Stack motion</h2><StackArt/></section></main>
 <footer><p>Stackroom UI · Design preview</p></footer></>
}
createRoot(document.getElementById('root')!).render(<App/>);
