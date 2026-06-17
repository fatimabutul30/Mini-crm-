const mongoose = require('mongoose');

const LeadSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
      match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please fill a valid email address'],
    },
    phone: {
      type: String,
      trim: true,
    },
    source: {
      type: String,
      required: [true, 'Source is required'],
      trim: true,
      default: 'Website Contact Form',
    },
    status: {
      type: String,
      enum: ['New', 'Contacted', 'Converted'],
      default: 'New',
    },
    notes: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Duplicate the ID field.
LeadSchema.virtual('id').get(function () {
  return this._id.toHexString();
});

// Ensure virtual fields are serialized.
LeadSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: function (doc, ret) {
    delete ret._id;
  },
});

const MongooseLead = mongoose.model('Lead', LeadSchema);

const fs = require('fs');
const path = require('path');

// Path for JSON storage
const dbPath = path.join(__dirname, '../config/mock_db.json');

// Helper to read/write JSON file
const getMockData = () => {
  if (!fs.existsSync(dbPath)) {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    fs.writeFileSync(dbPath, JSON.stringify({ users: [], leads: [] }, null, 2));
  }
  try {
    return JSON.parse(fs.readFileSync(dbPath, 'utf8'));
  } catch (e) {
    return { users: [], leads: [] };
  }
};

const saveMockData = (data) => {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
};

// Mock Lead Class
class MockLead {
  constructor(data) {
    this.id = data._id || data.id || Math.random().toString(36).substring(2, 9);
    this._id = this.id;
    this.name = data.name;
    this.email = data.email;
    this.phone = data.phone || '';
    this.source = data.source || 'Website Contact Form';
    this.status = data.status || 'New';
    this.notes = data.notes || '';
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = data.updatedAt || new Date().toISOString();
  }

  async save() {
    const data = getMockData();
    const index = data.leads.findIndex(l => l._id === this.id || l.id === this.id);
    this.updatedAt = new Date().toISOString();
    
    const leadData = {
      id: this.id,
      _id: this.id,
      name: this.name,
      email: this.email,
      phone: this.phone,
      source: this.source,
      status: this.status,
      notes: this.notes,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt
    };

    if (index >= 0) {
      data.leads[index] = leadData;
    } else {
      data.leads.push(leadData);
    }
    saveMockData(data);
    return this;
  }

  async deleteOne() {
    const data = getMockData();
    data.leads = data.leads.filter(l => l._id !== this.id && l.id !== this.id);
    saveMockData(data);
    return { deletedCount: 1 };
  }

  static find(queryObj = {}) {
    const data = getMockData();
    let results = [...data.leads];

    // Search by name, email, or source
    if (queryObj.$or) {
      const searchRegex = queryObj.$or[0].name; // this is the regex object
      results = results.filter(lead => 
        searchRegex.test(lead.name) || 
        searchRegex.test(lead.email) || 
        (lead.source && searchRegex.test(lead.source))
      );
    }

    // Filter by status
    if (queryObj.status) {
      results = results.filter(lead => lead.status === queryObj.status);
    }

    let sortedResults = [...results];

    const query = {
      sort: function(sortObj) {
        const field = Object.keys(sortObj)[0];
        const order = sortObj[field]; // 1 or -1
        sortedResults.sort((a, b) => {
          const valA = new Date(a[field]);
          const valB = new Date(b[field]);
          return order === -1 ? valB - valA : valA - valB;
        });
        return this;
      },
      then: function(resolve, reject) {
        resolve(sortedResults.map(l => new MockLead(l)));
      }
    };
    return query;
  }

  static findById(id) {
    const data = getMockData();
    const lead = data.leads.find(l => l._id === id || l.id === id);
    const leadInstance = lead ? new MockLead(lead) : null;

    const query = {
      then: function(resolve, reject) {
        resolve(leadInstance);
      }
    };
    return query;
  }

  static async countDocuments(queryObj = {}) {
    const data = getMockData();
    let results = [...data.leads];
    
    if (queryObj.status) {
      results = results.filter(lead => lead.status === queryObj.status);
    }
    return results.length;
  }

  static async create(leadData) {
    const newLead = new MockLead(leadData);
    await newLead.save();
    return newLead;
  }
}

// Proxy wrapper delegates to MockLead when global.useMockDB is true
const LeadProxy = new Proxy(function() {
  if (global.useMockDB) {
    return new MockLead(...arguments);
  } else {
    return new MongooseLead(...arguments);
  }
}, {
  get: (target, prop) => {
    if (global.useMockDB) {
      return MockLead[prop];
    }
    return MongooseLead[prop];
  },
  set: (target, prop, value) => {
    if (global.useMockDB) {
      MockLead[prop] = value;
      return true;
    }
    MongooseLead[prop] = value;
    return true;
  }
});

module.exports = LeadProxy;
