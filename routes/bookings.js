// bookings.js - Booking routes

const express = require('express');
const { createClient } = require('@supabase/supabase-js');
const { authenticateToken } = require('../middleware/authMiddleware');
const sendEmail = require('../email/sendEmail');

const router = express.Router();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

// CREATE BOOKING
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { room_id, check_in, check_out, total_price } = req.body;
    const user_id = req.user.id;

    if (!room_id || !check_in || !check_out || !total_price) {
      return res.status(400).json({
        error: 'Room, dates, and total price are required',
      });
    }

    const { data: room, error: roomError } = await supabase
      .from('rooms')
      .select('*')
      .eq('id', room_id)
      .single();

    if (roomError || !room) {
      return res.status(404).json({
        error: 'Room not found',
      });
    }

    const { data, error } = await supabase
      .from('bookings')
      .insert([
        {
          user_id,
          room_id,
          check_in,
          check_out,
          total_price,
          status: 'pending',
        },
      ])
      .select();

    if (error) {
      return res.status(500).json({
        error: error.message,
      });
    }

    const booking = data[0];

    try {
      await sendEmail({
        to: req.user.email,
        subject: 'Booking Confirmation',
        text: `Your booking for ${room.name} from ${check_in} to ${check_out} has been received. Total price: $${total_price}.`,
        html: `
          <p>Your booking for <strong>${room.name}</strong> has been received.</p>
          <p>Check-in: <strong>${check_in}</strong></p>
          <p>Check-out: <strong>${check_out}</strong></p>
          <p>Total price: <strong>$${total_price}</strong></p>
        `,
      });
    } catch (emailError) {
      console.log('Email sending failed:', emailError.message);
    }

    res.status(201).json({
      message: 'Booking created successfully',
      booking,
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
    });
  }
});

// MY BOOKINGS
router.get('/my', authenticateToken, async (req, res) => {
  try {
    const user_id = req.user.id;

    const { data, error } = await supabase
      .from('bookings')
      .select('*, rooms(*)')
      .eq('user_id', user_id)
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(500).json({
        error: error.message,
      });
    }

    res.json(data);
  } catch (error) {
    res.status(500).json({
      error: error.message,
    });
  }
});

// ADMIN: ALL BOOKINGS
router.get('/', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Admin privileges required',
      });
    }

    const { data, error } = await supabase
      .from('bookings')
      .select('*, users(name,email), rooms(*)')
      .order('created_at', { ascending: false });

    if (error) {
      return res.status(500).json({
        error: error.message,
      });
    }

    res.json(data);
  } catch (error) {
    res.status(500).json({
      error: error.message,
    });
  }
});

// ADMIN: UPDATE BOOKING STATUS
router.put('/:id/status', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Admin privileges required',
      });
    }

    const { id } = req.params;
    const { status } = req.body;

    if (!['pending', 'confirmed', 'cancelled'].includes(status)) {
      return res.status(400).json({
        error: 'Invalid status value',
      });
    }

    const { data, error } = await supabase
      .from('bookings')
      .update({ status })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return res.status(500).json({
        error: error.message,
      });
    }

    res.json(data);
  } catch (error) {
    res.status(500).json({
      error: error.message,
    });
  }
});

// CANCEL BOOKING
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;

    const { data: booking, error: fetchError } = await supabase
      .from('bookings')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchError || !booking) {
      return res.status(404).json({
        error: 'Booking not found',
      });
    }

    if (booking.user_id !== user_id && req.user.role !== 'admin') {
      return res.status(403).json({
        error: 'Not authorized to cancel this booking',
      });
    }

    const { error } = await supabase
      .from('bookings')
      .delete()
      .eq('id', id);

    if (error) {
      return res.status(500).json({
        error: error.message,
      });
    }

    res.json({
      success: true,
      message: 'Booking cancelled successfully',
    });
  } catch (error) {
    res.status(500).json({
      error: error.message,
    });
  }
});

module.exports = router;
