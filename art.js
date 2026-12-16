const icons={
heart:'<path d="M20.4 5.6A5.4 5.4 0 0 0 12 6.8 5.4 5.4 0 0 0 3.6 13L12 21l8.4-8a5.5 5.5 0 0 0 0-7.4Z"/>',
bag:'<path d="m4 8-1 11a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2L20 8H4Zm4 2V7a4 4 0 0 1 8 0v3"/>',
search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16.4 16.4 4.5 4.5"/>',
x:'<path d="m6 6 12 12M6 18 18 6"/>',plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
check:'<path d="m4.5 12.5 5 5 10-11"/>',
dice:'<g transform="rotate(-15 12 12)"><rect x="3.6" y="3.6" width="16.8" height="16.8" rx="4"/><path d="M7.8 8h.1M16 16h.1M7.8 16h.1M16 8h.1M12 12h.1" stroke-width="2.8"/></g>',
grid:'<rect x="3" y="3" width="7" height="7" rx="1.3"/><rect x="14" y="3" width="7" height="7" rx="1.3"/><rect x="3" y="14" width="7" height="7" rx="1.3"/><rect x="14" y="14" width="7" height="7" rx="1.3"/>',
list:'<path d="M9 5h12M9 12h12M9 19h12M3 5h.6M3 12h.6M3 19h.6" stroke-width="2.45"/>',
filter:'<path d="M3 7h4m5 0h9M3 17h9m5 0h4"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6.8v5.5l3.5 2"/>',
copy:'<rect x="8" y="7" width="12" height="14" rx="2"/><path d="M15 4V3H5q-2 0-2 2v11h2"/>',
swap:'<path d="M20.5 10A8.5 8.5 0 0 0 5 7l-2 3m0-5v5h5m-4.5 4A8.5 8.5 0 0 0 19 17l2-3m0 5v-5h-5"/>',
trash:'<path d="M3.5 6h17M9 6V3h6v3M6 6l1 14h10l1-14M10 10v6m4-6v6"/>',
top:'<path d="M6 5h12M5 16l7-7 7 7m-7-7v12"/>',
cook:'<path d="M6 14a4.6 4.6 0 0 1 1-9 5.8 5.8 0 0 1 10 0 4.6 4.6 0 0 1 1 9v6H6Zm0 3h12"/>',
book:'<path d="M12 6Q6 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>'
}
function icon(k){return '<svg class="ic" aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9">'+icons[k]+'</svg>'}
const art={
全部:'<g fill="#ff7446"><rect x="3" y="3" width="10" height="10" rx="3"/><rect x="17" y="3" width="10" height="10" rx="3"/><rect x="3" y="17" width="10" height="10" rx="3"/><rect x="17" y="17" width="10" height="10" rx="3"/></g>',
荤菜:'<path fill="#ffebc7" d="M14 19l-5 5c0 5-6 4-5 0-4 0-3-6 1-5l6-5z"/><path fill="#fa9840" d="M9 15q5-15 13-12C34 8 25 21 15 21q-6 0-6-6Z"/><path d="M10 13q2 6 8 7" fill="#d75e30"/><path d="M15 10q3-4 6-3" stroke="#ffe2a4" stroke-width="2.2"/>',
蔬菜:'<path d="M15 19C5 22 2 15 5 11 1 6 8 2 12 4c5-5 10-1 10 3 8 0 6 10 2 11-1 4-6 5-9 1Z" fill="#73b857"/><path d="m18 13-6 4-1-7-3 2q3 10-4 13l6 3c3-6 8-8 13-9l-1-4-7 4 5-5Z" fill="#a6d867"/><path d="m15 8 2-1m-9 0 1-1m14 6v1"/>',
水产:'<path d="M8 12C14 3 26 9 28 15c-4 9-15 9-20 3l-6 4 1-7-1-7z" fill="#83c7dc"/><path d="M12 9q3-6 9-3l-1 2M12 21l3 4 6-3" fill="#5491bf"/><path d="M20 9q-5 6 0 12m-8-8 2 2-2 2"/><circle cx="22.5" cy="14" r="1" fill="#352a22"/>',
蛋豆:'<path d="M6 9C11-1 21 2 22 7c2 4 8 5 5 12-3 5-8 2-11 6C8 31 2 24 3 18Z" fill="#fffefa"/><circle cx="15" cy="15" r="6.8" fill="#ffc334"/><path d="M12 13q1-2 3-2" stroke="#fff7ab" stroke-width="2"/>',
汤羹:'<path d="M9 7Q6 5 10 2m5 5q-3-2 0-5m6 5q-3-2 0-5" stroke="#ac7961"/><path d="m3 15 4 9q8 5 16 0l4-9" fill="#f98c5c"/><ellipse cx="15" cy="15" rx="12" ry="5" fill="#ffe097"/><path d="m18 16 9-10q2 0 1 3l-7 7m-13-2 2 1m3-2 2 1" fill="#fff7da"/><path d="M7 19q8 5 16 0" stroke="#fff0c7"/>',
主食:'<path d="M4 16Q2 9 7 9q1-6 6-5 4-4 7 2 6 0 5 5 4 2 1 5" fill="#fffefa"/><path d="M2 14q13 2 26 0-1 8-9 10l1 3H10l1-3Q3 22 2 14Z" fill="#76b7df"/><path d="M7 18q8 3 16 0" stroke="#eff8ff"/><path d="m9 10 1-1m5 2 1-1m3-2 1 1" stroke="#d5ae75"/>',
凉菜:'<path fill="#b7dcec" d="M2 16q1 10 13 10t13-10"/><ellipse fill="#fffefa" cx="15" cy="16" rx="13" ry="5"/><path fill="#81bb46" d="m6 15 4-7 5 3-4 7zm7-2 7-7 5 4-8 7zm3 2 7-2 1 4-8 2Z"/><path d="M10 12l3 1m4-1 3-3" stroke="#cbe58c"/><path d="m5 12 3-3m11 8 2-1M13 8l3-3" stroke="#e84b2f" stroke-width="3"/>',
甜点:'<path d="M3 14q1 9 6 12h13q5-4 5-12" fill="#f79e98"/><path d="M3 14q0-6 6-6 4-7 9-2 6-1 6 5 4 0 3 3Z" fill="#fff3ce"/><path d="M10 17v6m5-6v7m5-7v6"/><circle cx="15" cy="5" r="3.4" fill="#f95e4d"/>'
}
function draw(k){return '<svg viewBox="0 0 30 30" width="28" height="28" aria-hidden="true" fill="none" stroke="#493629" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+art[k]+'</svg>'}
