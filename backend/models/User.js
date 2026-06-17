const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password
UserSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const MongooseUser = mongoose.model('User', UserSchema);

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

// Mock User Class
class MockUser {
  constructor(data) {
    this._id = data._id || data.id || Math.random().toString(36).substring(2, 9);
    this.username = data.username;
    this.password = data.password;
    this.createdAt = data.createdAt || new Date().toISOString();
    this.updatedAt = data.updatedAt || new Date().toISOString();
  }

  async matchPassword(enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
  }

  static findOne({ username }) {
    const data = getMockData();
    const user = data.users.find(u => u.username === username.toLowerCase());
    const userInstance = user ? new MockUser(user) : null;

    const query = {
      select: function(fields) {
        if (fields && fields.includes('-password') && userInstance) {
          delete userInstance.password;
        }
        return this;
      },
      then: function(resolve, reject) {
        resolve(userInstance);
      }
    };
    return query;
  }

  static findById(id) {
    const data = getMockData();
    const user = data.users.find(u => u._id === id || u.id === id);
    const userInstance = user ? new MockUser(user) : null;

    const query = {
      select: function(fields) {
        if (fields && fields.includes('-password') && userInstance) {
          delete userInstance.password;
        }
        return this;
      },
      then: function(resolve, reject) {
        resolve(userInstance);
      }
    };
    return query;
  }

  static async countDocuments() {
    const data = getMockData();
    return data.users.length;
  }

  static async create(userData) {
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(userData.password, salt);
    
    const newUser = {
      _id: Math.random().toString(36).substring(2, 9),
      username: userData.username.toLowerCase(),
      password: hashedPassword,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const data = getMockData();
    data.users.push(newUser);
    saveMockData(data);

    return new MockUser(newUser);
  }
}

// Proxy wrapper delegates to MockUser when global.useMockDB is true
const UserProxy = new Proxy(function() {
  if (global.useMockDB) {
    return new MockUser(...arguments);
  } else {
    return new MongooseUser(...arguments);
  }
}, {
  get: (target, prop) => {
    if (global.useMockDB) {
      return MockUser[prop];
    }
    return MongooseUser[prop];
  },
  set: (target, prop, value) => {
    if (global.useMockDB) {
      MockUser[prop] = value;
      return true;
    }
    MongooseUser[prop] = value;
    return true;
  }
});

module.exports = UserProxy;
