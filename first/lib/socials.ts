import { siX, siInstagram, siFiverr, siUpwork } from 'simple-icons'

export type Social = { name: string; href: string; svg: string }

// Paste the official one-color SVG code between the backticks
const linkedinSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="2500" height="2389" viewBox="0 5 1036 990"><path d="M0 120c0-33.334 11.667-60.834 35-82.5C58.333 15.833 88.667 5 126 5c36.667 0 66.333 10.666 89 32 23.333 22 35 50.666 35 86 0 32-11.333 58.666-34 80-23.333 22-54 33-92 33h-1c-36.667 0-66.333-11-89-33S0 153.333 0 120zm13 875V327h222v668H13zm345 0h222V622c0-23.334 2.667-41.334 8-54 9.333-22.667 23.5-41.834 42.5-57.5 19-15.667 42.833-23.5 71.5-23.5 74.667 0 112 50.333 112 151v357h222V612c0-98.667-23.333-173.5-70-224.5S857.667 311 781 311c-86 0-153 37-201 111v2h-1l1-2v-95H358c1.333 21.333 2 87.666 2 199 0 111.333-.667 267.666-2 469z"/></svg>
`
const contraSvg = `<svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
<g clip-path="url(#clip0_1_2)">
<path fill-rule="evenodd" clip-rule="evenodd" d="M14.5837 6.53229C12.606 9.54834 10.017 12.1283 6.98663 14.0969C4.84665 15.5601 2.50067 16.75 0 17.611V18.3014H18.8041V-0.51245H18.1423C17.276 2.00859 16.0718 4.3757 14.5837 6.53229ZM22.2193 -0.51245V18.3822H41.0256V17.6917C38.5257 16.8308 36.1812 15.6408 34.0391 14.1776C31.0116 12.209 28.4204 9.62908 26.4427 6.61303C24.9388 4.43381 23.7239 2.03954 22.8554 -0.51245H22.2193ZM41.0256 21.6178H22.2193V40.5124H22.8554C23.7239 37.9612 24.938 35.5662 26.4427 33.387C28.4204 30.3709 31.0124 27.791 34.0391 25.8224C36.1812 24.3585 38.5257 23.1692 41.0256 22.3083V21.6178ZM18.8048 40.5124V21.6986H0.000754578V22.389C2.50067 23.25 4.84741 24.4399 6.98739 25.9031C10.017 27.8717 12.606 30.4525 14.5845 33.4677C16.0725 35.6243 17.2768 37.9906 18.1439 40.5117L18.8048 40.5124Z" fill="#14171F"/>
</g>
<defs>
<clipPath id="clip0_1_2">
<rect width="40" height="40" fill="white"/>
</clipPath>
</defs>
</svg>
`
const XSVG = `<svg fill="none" height="2260" width="2500" xmlns="http://www.w3.org/2000/svg" viewBox="0.254 0.25 500 451.95400000000006"><path d="M394.033.25h76.67L303.202 191.693l197.052 260.511h-154.29L225.118 294.205 86.844 452.204H10.127l179.16-204.77L.254.25H158.46l109.234 144.417zm-26.908 406.063h42.483L135.377 43.73h-45.59z" fill="#000"/></svg>`

const fiverrSvg = `<svg fill="#000000" width="800px" height="800px" viewBox="-2.5 -2 24 24" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMinYMin" class="jam jam-fiverr"><path d='M16.25 16.25v-10h-10v-.625c0-1.034.841-1.875 1.875-1.875H10V0H8.125A5.632 5.632 0 0 0 2.5 5.625v.625H0V10h2.5v6.25H0V20h8.75v-3.75h-2.5V10h6.285v6.25H10V20h8.75v-3.75h-2.5z'/><circle cx='14.375' cy='1.875' r='1.875'/></svg>`
const upworkSvg = `<svg fill="#000000" width="1600px" height="1600px" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
  <path d="M24.75 17.542c-1.469 0-2.849-0.62-4.099-1.635l0.302-1.432 0.010-0.057c0.276-1.521 1.13-4.078 3.786-4.078 1.99 0 3.604 1.615 3.604 3.604 0 1.984-1.615 3.599-3.604 3.599zM24.75 6.693c-3.385 0-6.016 2.198-7.083 5.818-1.625-2.443-2.865-5.38-3.583-7.854h-3.646v9.484c-0.005 1.875-1.521 3.391-3.396 3.396-1.875-0.005-3.391-1.526-3.396-3.396v-9.484h-3.646v9.484c0 3.885 3.161 7.068 7.042 7.068 3.885 0 7.042-3.182 7.042-7.068v-1.589c0.708 1.474 1.578 2.974 2.635 4.297l-2.234 10.495h3.729l1.62-7.615c1.417 0.906 3.047 1.479 4.917 1.479 4 0 7.25-3.271 7.25-7.266 0-4-3.25-7.25-7.25-7.25z"/>
</svg>`;

// TODO: put your real profile links here
export const socials: Social[] = [
    { name: 'LinkedIn', href: 'https://www.linkedin.com/in/sushil-kumar-377993217/', svg: linkedinSvg },
    // { name: 'X', href: 'https://x.com/YOUR-HANDLE', svg: XSVG },
    // { name: 'Instagram', href: 'https://www.instagram.com/YOUR-HANDLE', svg: siInstagram.svg },
]

export const freelance: Social[] = [
    { name: 'Contra', href: 'https://contra.com/sushil_dev/work?r=sushil_dev', svg: contraSvg },
    // { name: 'Fiverr', href: 'https://www.fiverr.com/YOUR-HANDLE', svg: fiverrSvg },
    // { name: 'Upwork', href: 'https://www.upwork.com/freelancers/YOUR-ID', svg: upworkSvg },
]