/** Runs while the HTML is loading. An expired login ends up on the dashboard's log-in card. */
export const HOME_REDIRECT_JS = `try{var l=localStorage;if(!location.hash&&l.getItem("artecks_access")&&l.getItem("artecks_user")){document.documentElement.style.visibility="hidden";location.replace(l.getItem("artecks_kid_mode")?"/progress":"/dashboard")}}catch(e){}`;
