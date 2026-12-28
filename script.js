// Hochzeitsdatum: bei Bedarf hier ändern. Format: Jahr, Monat (0 = Januar), Tag.
const weddingDate = new Date(2027, 4, 1, 13, 0, 0);
const rsvpEndpoint='https://script.google.com/macros/s/AKfycbwi1miaoCvyIvfzl5DPToH9yf1G2nynuUIk6jXwqRU6njCv5kTJoED4NG4E_htHfsQ/exec';
const authBuild='2026-11-02-1';
function updateCountdown(){const now=new Date();let diff=Math.max(0,weddingDate-now);const d=Math.floor(diff/86400000);diff%=86400000;const h=Math.floor(diff/3600000);diff%=3600000;const m=Math.floor(diff/60000);const s=Math.floor(diff/1000)%60;for(const [id,val] of Object.entries({days:d,hours:h,minutes:m,seconds:s})){const el=document.getElementById(id);if(el)el.textContent=String(val).padStart(2,'0')}}
updateCountdown();setInterval(updateCountdown,1000);
const toggle=document.querySelector('.menu-toggle'),nav=document.querySelector('#nav');toggle?.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));toggle.textContent=open?'×':'☰'});nav?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');toggle?.setAttribute('aria-expanded','false');if(toggle)toggle.textContent='☰'}));
const rsvpForm=document.querySelector('#rsvp-form');

const googleCalendarClientId='792532356903-sj2gskqvmljap5es0mg1pku0882jhi5e.apps.googleusercontent.com';
const calendarEvents=[
  {
    id:'pianmartin20270501trauung',
    title:'Trauung P&M',
    start:'2027-05-01T13:00:00',
    end:'2027-05-01T14:00:00',
    location:'Martin-Luther-Kirche Lohe, Loher Str. 12, 32545 Bad Oeynhausen',
    description:'https://www.google.com/maps/place/Martin-Luther-Kirche+Lohe+-+Ev.+Emmaus-Kirchengemeinde+Bad+Oeynhausen/@52.1789737,8.7966573,17z/data=!3m1!4b1!4m6!3m5!1s0x47ba6d0ff6d95eb3:0xa16dfd9204fe12c4!8m2!3d52.1789737!4d8.7992322!16s%2Fg%2F121lspbv'
  },
  {
    id:'pianmartin20270501feier',
    title:'Hochzeitsfeier P&M',
    start:'2027-05-01T14:30:00',
    end:'2027-05-01T23:30:00',
    location:'Gut Böckel, Rilkestraße 18, 32289 Rödinghausen-Bieren',
    description:'https://www.google.com/maps/place/Gut+B%C3%B6ckel/@52.2252998,8.5156535,18z/data=!3m1!4b1!4m6!3m5!1s0x47ba0532d34783f9:0xcaba94e6f25c1439!8m2!3d52.2252998!4d8.516941!16s%2Fg%2F1225dcm1'
  }
];

const calendarButton=document.querySelector('#calendar-download-button');
if(calendarButton){
  const calendarStatus=document.createElement('p');
  calendarStatus.id='calendar-status';
  calendarStatus.setAttribute('role','status');
  calendarStatus.setAttribute('aria-live','polite');
  calendarButton.insertAdjacentElement('afterend',calendarStatus);

  function requestCalendarAccessToken(){
    return new Promise((resolve,reject)=>{
      const tokenClient=google.accounts.oauth2.initTokenClient({
        client_id:googleCalendarClientId,
        scope:'https://www.googleapis.com/auth/calendar.events',
        callback:response=>{
          if(response.error) reject(new Error(response.error));
          else resolve(response.access_token);
        },
        error_callback:error=>reject(new Error(error.type||'popup_error'))
      });
      tokenClient.requestAccessToken({prompt:''});
    });
  }

  async function addCalendarEvent(event,accessToken){
    const response=await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events`,{
      method:'POST',
      headers:{Authorization:`Bearer ${accessToken}`,'Content-Type':'application/json'},
      body:JSON.stringify({
        id:event.id,
        summary:event.title,
        location:event.location,
        description:event.description,
        start:{dateTime:event.start,timeZone:'Europe/Berlin'},
        end:{dateTime:event.end,timeZone:'Europe/Berlin'},
        reminders:{useDefault:false,overrides:[{method:'popup',minutes:1440}]}
      })
    });
    if(response.status===409) return 'already-added';
    if(!response.ok) throw new Error(`calendar_api_${response.status}`);
    return 'added';
  }

  calendarButton.addEventListener('click',async()=>{
    if(googleCalendarClientId==='YOUR_GOOGLE_OAUTH_CLIENT_ID'){
      calendarStatus.textContent='Der Google-Kalenderzugriff ist noch nicht eingerichtet.';
      return;
    }
    calendarButton.disabled=true;
    calendarStatus.textContent='Bitte bestätige den Zugriff auf deinen Google Kalender.';
    try{
      const accessToken=await requestCalendarAccessToken();
      const results=await Promise.allSettled(calendarEvents.map(event=>addCalendarEvent(event,accessToken)));
      const completed=results.filter(result=>result.status==='fulfilled').length;
      if(completed===calendarEvents.length){
        calendarStatus.textContent='Beide Termine sind jetzt in deinem Google Kalender.';
      }else if(completed>0){
        calendarStatus.textContent=`${completed} von ${calendarEvents.length} Terminen wurden eingetragen. Klicke erneut, um den fehlenden Termin hinzuzufügen.`;
      }else{
        throw new Error('calendar_api_failed');
      }
    }catch(error){
      calendarStatus.textContent=error.message==='access_denied'
        ? 'Der Kalenderzugriff wurde nicht erlaubt.'
        : 'Der Kalenderzugriff ist fehlgeschlagen. Bitte versuche es erneut.';
    }finally{
      calendarButton.disabled=false;
    }
  });
}

if(rsvpForm){
  const guestFields=document.querySelector('#guest-fields');
  const submitButton=rsvpForm.querySelector('[type="submit"]');
  const status=document.querySelector('#form-status');
  const getRsvpPersonCount=()=>Number(rsvpForm.querySelector('[name="people"]')?.value)||0;

  rsvpForm.addEventListener('submit',e=>{
    e.preventDefault();
    if(!rsvpEndpoint){
      status.textContent=getRsvpPersonCount()===1
        ? 'Die Online-Anmeldung ist noch nicht eingerichtet. Deine Antwort wurde nicht gespeichert.'
        : 'Die Online-Anmeldung ist noch nicht eingerichtet. Eure Antwort wurde nicht gespeichert.';
      return;
    }

    let responseFrame=document.querySelector('#rsvp-response-frame');
    if(!responseFrame){
      responseFrame=document.createElement('iframe');
      responseFrame.name='rsvp-response-frame';
      responseFrame.id='rsvp-response-frame';
      responseFrame.title='Rückmeldung zur Anmeldung';
      responseFrame.hidden=true;
      document.body.append(responseFrame);
    }

    let honeypot=rsvpForm.querySelector('[name="website"]');
    if(!honeypot){
      honeypot=document.createElement('input');
      honeypot.type='hidden';
      honeypot.name='website';
      rsvpForm.append(honeypot);
    }

    let requestId=rsvpForm.querySelector('[name="requestId"]');
    if(!requestId){
      requestId=document.createElement('input');
      requestId.type='hidden';
      requestId.name='requestId';
      rsvpForm.append(requestId);
    }
    requestId.value=Array.from(crypto.getRandomValues(new Uint8Array(16)))
      .map(value=>value.toString(16).padStart(2,'0'))
      .join('');

    const handleResponse=event=>{
      if(event.data?.type!=='rsvp-result'||event.data.requestId!==requestId.value)return;
      window.removeEventListener('message',handleResponse);
      window.clearTimeout(responseTimeout);
      submitButton.disabled=false;
      if(event.data.ok){
        status.textContent=getRsvpPersonCount()===1
          ? 'Vielen Dank, deine Rückmeldung wurde gespeichert. Die Seite wird in wenigen Sekunden aktualisiert.'
          : 'Vielen Dank, eure Rückmeldung wurde gespeichert. Die Seite wird in wenigen Sekunden aktualisiert.';
        window.setTimeout(()=>window.location.reload(),4000);
      }else if(event.data.alreadySubmitted){
        status.textContent=getRsvpPersonCount()===1
          ? 'Mit diesem persönlichen Kennwort wurde bereits eine Rückmeldung abgegeben. Falls noch etwas korrigiert werden muss, melde dich bitte bei uns 😊'
          : 'Mit diesem persönlichen Kennwort wurde bereits eine Rückmeldung abgegeben. Falls noch etwas korrigiert werden muss, meldet euch bitte bei uns 😊';
      }else{
        status.textContent=getRsvpPersonCount()===1
          ? 'Die Rückmeldung konnte nicht gespeichert werden. Bitte versuche es später erneut.'
          : 'Die Rückmeldung konnte nicht gespeichert werden. Bitte versucht es später erneut.';
      }
    };
    window.addEventListener('message',handleResponse);
    const responseTimeout=window.setTimeout(()=>{
      window.removeEventListener('message',handleResponse);
      submitButton.disabled=false;
      status.textContent=getRsvpPersonCount()===1
        ? 'Keine Bestätigung vom Google-Sheets-Endpunkt erhalten. Bitte prüfe die Eintragung, bevor du erneut absendest.'
        : 'Keine Bestätigung vom Google-Sheets-Endpunkt erhalten. Bitte prüft die Eintragung, bevor ihr erneut absendet.';
    },20000);

    submitButton.disabled=true;
    status.textContent=getRsvpPersonCount()===1
      ? 'Deine Rückmeldung wird gespeichert …'
      : 'Eure Rückmeldung wird gespeichert …';
    rsvpForm.action=rsvpEndpoint;
    rsvpForm.target=responseFrame.name;
    rsvpForm.submit();
  });
}

const passwordForm=document.querySelector('#password-form');
const accessStorageKey='wedding-personalized-access';
const passwordStatus=document.querySelector('#password-status');

function showAuthenticatedSite(access, persist=true){
  if(!access||typeof access.password!=='string'||!Array.isArray(access.guests))return false;
  if(!access.admin&&(!access.guests.length
      ||access.guests.some(guest=>!guest.firstName||typeof guest.lastName!=='string')))return false;
  if(persist){
    try{
      sessionStorage.setItem(accessStorageKey,JSON.stringify(access));
    }catch(error){
      console.error('Die Anmeldung konnte nicht für diese Sitzung gespeichert werden.',error);
      passwordStatus.textContent='Die Anmeldung ist aktiv, bleibt aber nach einem Neuladen nicht gespeichert.';
    }
  }
  document.body.classList.add('authenticated');
  if(access.admin){
    rsvpForm.hidden=true;
    const adminNotice=document.createElement('p');
    adminNotice.className='admin-rsvp-note';
    adminNotice.textContent='Ihr seid mit dem Admin-Passwort angemeldet. Für die Rückmeldung bitte den individuellen Gäste-Code verwenden.';
    rsvpForm.before(adminNotice);
    return true;
  }

  const guestFields=document.querySelector('#guest-fields');
  guestFields.replaceChildren();
  access.guests.forEach(guest=>{
    const fields=document.createElement('div');
    fields.className='guest-fields';
    const nameLabel=document.createElement('label');
    nameLabel.className='guest-name';
    nameLabel.textContent='Name';
    const nameInput=document.createElement('input');
    nameInput.name='guestName';
    nameInput.autocomplete='name';
    nameInput.required=true;
    nameInput.readOnly=true;
    nameInput.value=[guest.firstName,guest.lastName].filter(Boolean).join(' ');
    nameLabel.append(nameInput);

    const attendanceButton=document.createElement('button');
    attendanceButton.type='button';
    attendanceButton.className='attendance-toggle is-coming';
    attendanceButton.setAttribute('aria-pressed','true');
    attendanceButton.setAttribute('aria-label',`${nameInput.value}: kommt. Status ändern.`);
    attendanceButton.innerHTML='<span class="attendance-switch" aria-hidden="true"><span></span></span><span class="attendance-state">Kommt</span><span class="attendance-hint">Ändern</span>';
    const attendanceInput=document.createElement('input');
    attendanceInput.type='hidden';
    attendanceInput.name='attendance';
    attendanceInput.value='Ja, wir kommen';
    attendanceButton.addEventListener('click',()=>{
      const isComing=attendanceInput.value!=='Ja, wir kommen';
      attendanceInput.value=isComing?'Ja, wir kommen':'Leider verhindert';
      attendanceButton.querySelector('.attendance-state').textContent=isComing?'Kommt':'Kommt nicht';
      attendanceButton.classList.toggle('is-coming',isComing);
      attendanceButton.classList.toggle('is-not-coming',!isComing);
      attendanceButton.setAttribute('aria-pressed',String(isComing));
      attendanceButton.setAttribute('aria-label',`${nameInput.value}: ${isComing?'kommt':'kommt nicht'}. Status ändern.`);
    });

    fields.append(nameLabel,attendanceButton,attendanceInput);
    guestFields.append(fields);
  });
  let guestCount=rsvpForm.querySelector('[name="people"]');
  if(!guestCount){
    guestCount=document.createElement('input');
    guestCount.type='hidden';
    guestCount.name='people';
    rsvpForm.append(guestCount);
  }
  guestCount.value=String(access.guests.length);

  let accessPassword=rsvpForm.querySelector('[name="accessPassword"]');
  if(!accessPassword){
    accessPassword=document.createElement('input');
    accessPassword.type='hidden';
    accessPassword.name='accessPassword';
    rsvpForm.append(accessPassword);
  }
  accessPassword.value=access.password;
  return true;
}

if(passwordForm){
  const savedAccess=sessionStorage.getItem(accessStorageKey);
  if(savedAccess){
    try{
      if(!showAuthenticatedSite(JSON.parse(savedAccess),false)){
        sessionStorage.removeItem(accessStorageKey);
      }
    }catch(error){
      console.error('Die gespeicherte Anmeldung ist ungültig.',error);
      sessionStorage.removeItem(accessStorageKey);
    }
  }

  passwordForm.addEventListener('submit',event=>{
    event.preventDefault();
    const passwordInput=passwordForm.querySelector('[name="password"]');
    const submitButton=passwordForm.querySelector('[type="submit"]');
    let responseFrame=document.querySelector('#rsvp-response-frame');
    if(!responseFrame){
      responseFrame=document.createElement('iframe');
      responseFrame.name='rsvp-response-frame';
      responseFrame.id='rsvp-response-frame';
      responseFrame.title='Antwort der Passwortprüfung';
      responseFrame.hidden=true;
      document.body.append(responseFrame);
    }

    let requestId=passwordForm.querySelector('[name="requestId"]');
    if(!requestId){
      requestId=document.createElement('input');
      requestId.type='hidden';
      requestId.name='requestId';
      passwordForm.append(requestId);
    }
    requestId.value=Array.from(crypto.getRandomValues(new Uint8Array(16)))
      .map(value=>value.toString(16).padStart(2,'0'))
      .join('');

    const handleResponse=response=>{
      if(response.data?.type!=='rsvp-result'||response.data.requestId!==requestId.value)return;
      window.removeEventListener('message',handleResponse);
      window.clearTimeout(responseTimeout);
      submitButton.disabled=false;
      if(response.data.authBuild!==authBuild){
        passwordStatus.textContent='Die veröffentlichte Passwortprüfung ist veraltet. Bitte aktualisiert die Google-Apps-Script-Bereitstellung.';
      }else if(response.data.ok&&showAuthenticatedSite({
        password:passwordInput.value,
        admin:Boolean(response.data.admin),
        guests:Array.isArray(response.data.guests)?response.data.guests:[]
      })){
        passwordStatus.textContent='';
      }else if(!response.data.ok){
        passwordStatus.textContent='Scheinbar hast du dich vertippt. Überprüfe nochmal dein persönliches Kennwort.';
      }else{
        passwordStatus.textContent='Scheinbar hast du dich vertippt. Überprüfe nochmal dein persönliches Kennwort.';
      }
    };
    window.addEventListener('message',handleResponse);
    const responseTimeout=window.setTimeout(()=>{
      window.removeEventListener('message',handleResponse);
      submitButton.disabled=false;
      passwordStatus.textContent='Keine Bestätigung vom Google-Sheets-Endpunkt erhalten. Bitte versucht es später erneut.';
    },20000);

    submitButton.disabled=true;
    passwordStatus.textContent='Gleich gehts weiter...';
    passwordForm.action=rsvpEndpoint;
    passwordForm.target=responseFrame.name;
    passwordForm.submit();
  });
}
