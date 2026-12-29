/* Pripojenie na Supabase (databáza + prihlasovanie).
   Verejný "publishable" kľúč – smie byť v kóde stránky; dáta chráni RLS v databáze. */
(function () {
  var SUPABASE_URL = 'https://dzebyilpbbulzjvvhygd.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_WlcVZZpkbjzokCQLsUsg3w_eTbwAfJp';
  if (!window.supabase || !window.supabase.createClient) {
    console.error('Supabase knižnica sa nenačítala.');
    return;
  }
  window.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
})();
