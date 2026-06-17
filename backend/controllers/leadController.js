const Lead = require('../models/Lead');

// @desc    Get all leads with search, filter, sort and compute stats
// @route   GET /api/leads
// @access  Private
const getLeads = async (req, res) => {
  try {
    let queryObj = {};

    // Search by name, email, or source
    if (req.query.search) {
      const searchRegex = new RegExp(req.query.search, 'i');
      queryObj.$or = [
        { name: searchRegex },
        { email: searchRegex },
        { source: searchRegex }
      ];
    }

    // Filter by status
    if (req.query.status && req.query.status !== 'All') {
      queryObj.status = req.query.status;
    }

    // Sort by date created (default desc)
    let sortOrder = -1;
    if (req.query.sort === 'asc') {
      sortOrder = 1;
    }
    const sort = { createdAt: sortOrder };

    // Fetch leads matching the query
    const leads = await Lead.find(queryObj).sort(sort);

    // Calculate statistics (for dashboard cards)
    const total = await Lead.countDocuments({});
    const newCount = await Lead.countDocuments({ status: 'New' });
    const contacted = await Lead.countDocuments({ status: 'Contacted' });
    const converted = await Lead.countDocuments({ status: 'Converted' });

    return res.status(200).json({
      success: true,
      count: leads.length,
      stats: {
        total,
        new: newCount,
        contacted,
        converted
      },
      leads
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single lead by ID
// @route   GET /api/leads/:id
// @access  Private
const getLeadById = async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }
    return res.status(200).json({ success: true, lead });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create new lead
// @route   POST /api/leads
// @access  Public (so contact form on website can submit leads)
const createLead = async (req, res) => {
  try {
    const { name, email, phone, source, status, notes } = req.body;

    // Validation helper
    if (!name || !email) {
      return res.status(400).json({ success: false, message: 'Name and email are required fields' });
    }

    const lead = await Lead.create({
      name,
      email,
      phone,
      source: source || 'Website Contact Form',
      status: status || 'New',
      notes: notes || ''
    });

    return res.status(201).json({ success: true, lead });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ success: false, message: messages.join(', ') });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update lead details (status, notes, etc.)
// @route   PUT /api/leads/:id
// @access  Private
const updateLead = async (req, res) => {
  try {
    const { name, email, phone, source, status, notes } = req.body;

    let lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    // Update fields if provided
    if (name !== undefined) lead.name = name;
    if (email !== undefined) lead.email = email;
    if (phone !== undefined) lead.phone = phone;
    if (source !== undefined) lead.source = source;
    if (status !== undefined) lead.status = status;
    if (notes !== undefined) lead.notes = notes;

    await lead.save();

    return res.status(200).json({ success: true, lead });
  } catch (error) {
    if (error.name === 'ValidationError') {
      const messages = Object.values(error.errors).map(val => val.message);
      return res.status(400).json({ success: false, message: messages.join(', ') });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Delete lead
// @route   DELETE /api/leads/:id
// @access  Private
const deleteLead = async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ success: false, message: 'Lead not found' });
    }

    await lead.deleteOne();

    return res.status(200).json({ success: true, message: 'Lead successfully deleted' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getLeads,
  getLeadById,
  createLead,
  updateLead,
  deleteLead
};
