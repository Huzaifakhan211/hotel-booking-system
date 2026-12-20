const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createClient } = require('@supabase/supabase-js');
const router = express.Router();
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

function fail(res, error, step) {
  const code = String(error?.code || '');
  console.error('Authentication step failed:', step, /^[A-Z0-9_]{1,24}$/.test(code) ? code : 'unknown');
  if (code === '23505') return res.status(409).json({error:'Account already exists. Use Login.'});
  let message = 'Database request failed. Check Supabase URL, key and project status.';
  if (/invalid api key|unauthorized|invalid jwt/i.test(error?.message || '')) message = 'Check SUPABASE_KEY and SUPABASE_URL in .env and restart the server.';
  if (/fetch failed|network/i.test(error?.message || '')) message = 'Cannot reach Supabase. Check the project URL and internet connection.';
  if (code === '42501') message = 'Database permission denied. Check server key and table permissions.';
  if (['42P01','PGRST205','PGRST204','42703'].includes(code)) message = 'Check the Supabase users table and columns.';
  if (step === 'server') message = 'Authentication server error. Check the VS Code terminal.';
  return res.status(500).json({error:message});
}

function finish(res, user, status) {
  const {id, name, email, role} = user;
  const token = jwt.sign({id, email, role}, process.env.JWT_SECRET, {expiresIn:'7d'});
  return res.status(status).json({token, user:{id, name, email, role}});
}

router.use((req, res, next) => {
  if (!process.env.JWT_SECRET?.trim()) return res.status(500).json({error:'Set JWT_SECRET in .env and restart the server.'});
  next();
});

router.post('/register', async (req, res) => {
  try {
    const {name, email, password} = req.body;
    if (!name || !email || !password) return res.status(400).json({error:'Name, email, and password are required'});
    const lookup = await supabase.from('users').select('id').eq('email', email).maybeSingle();
    if (lookup.error) return fail(res, lookup.error, 'lookup');
    if (lookup.data) return res.status(409).json({error:'Email already registered. Use Login.'});
    const password_hash = await bcrypt.hash(password, 10);
    const {data, error} = await supabase.from('users')
      .insert([{name, email, password_hash, role:'user'}])
      .select('id, name, email, role').single();
    if (error || !data) return fail(res, error, 'registration');
    return finish(res, data, 201);
  } catch (error) { return fail(res, error, 'server'); }
});

router.post('/login', async (req, res) => {
  try {
    const {email, password} = req.body;
    if (!email || !password) return res.status(400).json({error:'Email and password are required'});
    const {data:user, error} = await supabase.from('users')
      .select('id, name, email, password_hash, role').eq('email', email).maybeSingle();
    if (error) return fail(res, error, 'login');
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({error:'Invalid email or password'});
    }
    return finish(res, user, 200);
  } catch (error) { return fail(res, error, 'server'); }
});
module.exports = router;
