export const shell=`
<defs>
 <linearGradient id="shell" x1=".28" x2=".68" y2="1">
 <stop stop-color="white"/><stop offset=".23" stop-color="#f2f4eb"/><stop offset=".64" stop-color="#dce0dc"/>
 <stop offset=".86" stop-color="#9ba5a7"/><stop offset="1" stop-color="#505e65"/></linearGradient>
 <radialGradient id="dark" cx=".33" cy=".22" r=".8">
 <stop stop-color="#465356"/><stop offset=".6" stop-color="#20262a"/><stop offset="1" stop-color="#0b0e11"/></radialGradient>
 <linearGradient id="glass" x2=".36" y2="1">
 <stop stop-color="#4d595c"/><stop offset=".3" stop-color="#222e31"/><stop offset=".64" stop-color="#0b1115"/><stop offset="1" stop-color="#172126"/></linearGradient>
 <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1">
 <stop stop-color="#566165"/><stop offset=".3" stop-color="#ebefef"/><stop offset=".55" stop-color="#707b7f"/><stop offset="1" stop-color="#182529"/></linearGradient>
 <g id="ear">
 <rect x="30" y="105" width="44" height="84" rx="22" fill="url(#dark)"/>
 <rect x="29" y="112" width="32" height="67" rx="16" fill="url(#shell)"/>
 <rect x="43" y="111" width="11" height="69" rx="5" fill="#343b3e"/>
 <rect x="45" y="120" width="5" height="51" rx="3" class="glow"/>
 <rect x="33" y="132" width="4" height="24" rx="2" fill="#586062"/>
 </g>
</defs>
<rect x="157" y="35" width="8" height="37" rx="3" fill="url(#metal)"/>
<circle cx="161" cy="28" r="14" fill="url(#dark)"/>
<circle cx="161" cy="27" r="8" class="glow"/>
<ellipse cx="158" cy="23" rx="4" ry="2" fill="#fff"/>
<use href="#ear"/><use href="#ear" transform="translate(320) scale(-1 1)"/>
<rect x="50" y="60" width="220" height="158" rx="68" fill="url(#shell)" stroke="#aab3b6"/>
<path d="M85 78q12-12 40-12h61" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>
<g fill="#455155"><rect x="144" y="73" width="32" height="6" rx="3"/><circle cx="138" cy="76" r="3"/></g>
<rect x="147" y="75" width="15" height="2" rx="1" class="glow"/>
<rect x="64" y="86" width="192" height="118" rx="53" fill="url(#metal)"/>
<rect x="66" y="87" width="188" height="113" rx="50" fill="url(#glass)" stroke="#11171a" stroke-width="4"/>
<path d="M79 127q4-29 36-31h81q-68 6-117 31" fill="#fff" opacity=".14"/>
`
