// rooms.js - Routes for room listing, filtering, details, and room management

const express = require('express');
const { createClient } = require('@supabase/supabase-js');

const router = express.Router();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

// GET /api/rooms
router.get('/', async (req, res) => {
  try {
    const { type, minPrice, maxPrice } = req.query;

    let query = supabase.from('rooms').select('*');

    if (type) query = query.eq('type', type);
    if (minPrice) query = query.gte('price_per_night', parseFloat(minPrice));
    if (maxPrice) query = query.lte('price_per_night', parseFloat(maxPrice));

    const { data, error } = await query.order('price_per_night', {
      ascending: true,
    });

    if (error) return res.status(500).json({ error: error.message });

    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/rooms/:id
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from('rooms')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      return res.status(404).json({ error: 'Room not found' });
    }

    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/rooms - Add room
router.post('/', async (req, res) => {
  try {
    const {
      name,
      type,
      price_per_night,
      capacity,
      description,
      image_url,
      is_available,
    } = req.body;

    const { data, error } = await supabase
      .from('rooms')
      .insert([
        {
          name,
          type,
          price_per_night,
          capacity,
          description,
          image_url,
          is_available,
        },
      ])
      .select();

    if (error) return res.status(500).json({ error: error.message });

    res.status(201).json(data[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT /api/rooms/:id - Update room
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from('rooms')
      .update(req.body)
      .eq('id', id)
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });

    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/rooms/:id - Delete room
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const { error } = await supabase.from('rooms').delete().eq('id', id);

    if (error) return res.status(500).json({ error: error.message });

    res.json({
      success: true,
      message: 'Room deleted successfully',
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
