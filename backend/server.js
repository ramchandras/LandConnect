
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { AccessToken } = require('livekit-server-sdk');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'landconnect-demo-secret';

// =====================================================
// MONGODB MODELS
// =====================================================

const counterSchema = new mongoose.Schema({
  _id: String,
  seq: { type: Number, default: 0 },
});

const Counter = mongoose.model('Counter', counterSchema);

async function nextSequence(name) {
  const result = await Counter.findByIdAndUpdate(
    name,
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  return result.seq;
}

const userSchema = new mongoose.Schema({
  id: { type: Number, unique: true, index: true },
  name: { type: String, required: true, trim: true },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: { type: String, required: true },
  role: {
    type: String,
    enum: ['Buyer', 'Seller', 'Broker'],
    required: true,
  },
}, { timestamps: true });

const propertySchema = new mongoose.Schema({
  id: { type: Number, unique: true, index: true },
  title: { type: String, required: true, trim: true },
  location: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 1 },
  area: { type: String, required: true, trim: true },
  type: { type: String, required: true },
  description: { type: String, required: true, trim: true },
  ownerId: { type: Number, default: null, index: true },
}, { timestamps: true });

const messageSchema = new mongoose.Schema({
  id: { type: Number, required: true },
  senderId: { type: Number, required: true },
  senderName: { type: String, required: true },
  receiverId: { type: Number, required: true },
  message: { type: String, required: true },
  createdAt: { type: String, required: true },
}, { _id: false });

const conversationSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true, index: true },
  propertyId: { type: Number, required: true, index: true },
  propertyTitle: { type: String, required: true },
  participants: { type: [Number], required: true },
  createdAt: { type: String, required: true },
  messages: { type: [messageSchema], default: [] },
}, { timestamps: true });

const User = mongoose.model('User', userSchema);
const Property = mongoose.model('Property', propertySchema);
const Conversation = mongoose.model('Conversation', conversationSchema);

function cleanDocument(doc) {
  const value = doc && typeof doc.toObject === 'function'
    ? doc.toObject()
    : { ...doc };

  delete value._id;
  delete value.__v;
  delete value.password;

  return value;
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

// =====================================================
// AUTHENTICATION
// =====================================================

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required',
      });
    }

    if (!['Buyer', 'Seller', 'Broker'].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user role',
      });
    }

    if (String(password).length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters',
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    if (await User.findOne({ email: normalizedEmail })) {
      return res.status(409).json({
        success: false,
        message: 'Email is already registered',
      });
    }

    const user = await User.create({
      id: await nextSequence('user'),
      name: String(name).trim(),
      email: normalizedEmail,
      password: await bcrypt.hash(password, 10),
      role,
    });

    const token = jwt.sign(
      { userId: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: '1d' }
    );

    return res.status(201).json({
      success: true,
      message: 'Registration successful',
      token,
      user: publicUser(user),
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Email is already registered',
      });
    }

    console.error('Registration error:', error);

    return res.status(500).json({
      success: false,
      message: 'Registration failed',
    });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
      });
    }

    const user = await User.findOne({
      email: String(email).trim().toLowerCase(),
    });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const token = jwt.sign(
      { userId: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: '1d' }
    );

    return res.json({
      success: true,
      message: 'Login successful',
      token,
      user: publicUser(user),
    });

  } catch (error) {
    console.error('Login error:', error);

    return res.status(500).json({
      success: false,
      message: 'Login failed',
    });
  }
});

// =====================================================
// JWT AUTHENTICATION AND ROLE PERMISSIONS
// =====================================================

function authenticateToken(req, res, next) {
  const header = req.headers.authorization;
  const token = header && header.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication token required',
    });
  }

  jwt.verify(token, JWT_SECRET, (error, user) => {
    if (error) {
      return res.status(403).json({
        success: false,
        message: 'Invalid or expired token',
      });
    }

    req.user = user;
    next();
  });
}

function allowListingManagement(req, res, next) {
  if (!['Seller', 'Broker'].includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'Only sellers and brokers can manage listings',
    });
  }

  next();
}

// =====================================================
// PROPERTY MANAGEMENT
// =====================================================

app.post(
  '/api/properties',
  authenticateToken,
  allowListingManagement,
  async (req, res) => {
    try {
      const {
        title,
        location,
        price,
        area,
        type,
        description,
      } = req.body;

      if (!title || !location || price === undefined ||
          !area || !type || !description) {
        return res.status(400).json({
          success: false,
          message: 'All property fields are required',
        });
      }

      const numericPrice = Number(price);

      if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Enter a valid property price',
        });
      }

      const property = await Property.create({
        id: await nextSequence('property'),
        title: String(title).trim(),
        location: String(location).trim(),
        price: numericPrice,
        area: String(area).trim(),
        type,
        description: String(description).trim(),
        ownerId: req.user.userId,
      });

      return res.status(201).json({
        success: true,
        message: 'Property created successfully',
        data: cleanDocument(property),
      });

    } catch (error) {
      console.error('Create property error:', error);

      return res.status(500).json({
        success: false,
        message: 'Unable to create property',
      });
    }
  }
);

app.get(
  '/api/my-properties',
  authenticateToken,
  allowListingManagement,
  async (req, res) => {
    try {
      const items = await Property.find({
        ownerId: req.user.userId,
      }).sort({ createdAt: -1 }).lean();

      return res.json({
        success: true,
        count: items.length,
        data: items.map(cleanDocument),
      });

    } catch (error) {
      console.error('Get my properties error:', error);

      return res.status(500).json({
        success: false,
        message: 'Unable to load your properties',
      });
    }
  }
);

app.put(
  '/api/properties/:id',
  authenticateToken,
  allowListingManagement,
  async (req, res) => {
    try {
      const property = await Property.findOne({
        id: Number(req.params.id),
      });

      if (!property) {
        return res.status(404).json({
          success: false,
          message: 'Property not found',
        });
      }

      if (property.ownerId !== req.user.userId) {
        return res.status(403).json({
          success: false,
          message: 'You cannot edit another user property',
        });
      }

      const {
        title,
        location,
        price,
        area,
        type,
        description,
      } = req.body;

      if (
        price !== undefined &&
        (!Number.isFinite(Number(price)) || Number(price) <= 0)
      ) {
        return res.status(400).json({
          success: false,
          message: 'Enter a valid property price',
        });
      }

      if (title !== undefined) property.title = String(title).trim();
      if (location !== undefined) property.location = String(location).trim();
      if (price !== undefined) property.price = Number(price);
      if (area !== undefined) property.area = String(area).trim();
      if (type !== undefined) property.type = type;
      if (description !== undefined) property.description = String(description).trim();

      await property.save();

      return res.json({
        success: true,
        message: 'Property updated successfully',
        data: cleanDocument(property),
      });

    } catch (error) {
      console.error('Update property error:', error);

      return res.status(500).json({
        success: false,
        message: 'Unable to update property',
      });
    }
  }
);

app.delete(
  '/api/properties/:id',
  authenticateToken,
  allowListingManagement,
  async (req, res) => {
    try {
      const property = await Property.findOne({
        id: Number(req.params.id),
      });

      if (!property) {
        return res.status(404).json({
          success: false,
          message: 'Property not found',
        });
      }

      if (property.ownerId !== req.user.userId) {
        return res.status(403).json({
          success: false,
          message: 'You cannot delete another user property',
        });
      }

      await Property.deleteOne({ _id: property._id });

      return res.json({
        success: true,
        message: 'Property deleted successfully',
      });

    } catch (error) {
      console.error('Delete property error:', error);

      return res.status(500).json({
        success: false,
        message: 'Unable to delete property',
      });
    }
  }
);

app.get('/api/properties', async (req, res) => {
  try {
    const items = await Property.find()
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      count: items.length,
      data: items.map(cleanDocument),
    });

  } catch (error) {
    console.error('Get properties error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to load properties',
    });
  }
});

app.get('/api/properties/:id', async (req, res) => {
  try {
    const item = await Property.findOne({
      id: Number(req.params.id),
    }).lean();

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Property not found',
      });
    }

    return res.json({
      success: true,
      data: cleanDocument(item),
    });

  } catch (error) {
    console.error('Get property error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to load property',
    });
  }
});

// =====================================================
// MESSAGING SYSTEM
// =====================================================

app.post('/api/messages', authenticateToken, async (req, res) => {
  try {
    const { propertyId, message } = req.body;

    if (!propertyId || !message || !String(message).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Property ID and message are required',
      });
    }

    const property = await Property.findOne({
      id: Number(propertyId),
    });

    if (!property) {
      return res.status(404).json({
        success: false,
        message: 'Property not found',
      });
    }

    if (!property.ownerId) {
      return res.status(400).json({
        success: false,
        message: 'Messaging is unavailable for this sample listing',
      });
    }

    if (property.ownerId === req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'You cannot message yourself',
      });
    }

    const sender = await User.findOne({
      id: req.user.userId,
    });

    const receiver = await User.findOne({
      id: property.ownerId,
    });

    if (!sender || !receiver) {
      return res.status(404).json({
        success: false,
        message: 'Conversation participant not found',
      });
    }

    let conversation = await Conversation.findOne({
      propertyId: property.id,
      participants: {
        $all: [sender.id, receiver.id],
        $size: 2,
      },
    });

    if (!conversation) {
      conversation = new Conversation({
        id: String(await nextSequence('conversation')),
        propertyId: property.id,
        propertyTitle: property.title,
        participants: [sender.id, receiver.id],
        createdAt: new Date().toISOString(),
        messages: [],
      });
    }

    const newMessage = {
      id: await nextSequence('message'),
      senderId: sender.id,
      senderName: sender.name,
      receiverId: receiver.id,
      message: String(message).trim(),
      createdAt: new Date().toISOString(),
    };

    conversation.messages.push(newMessage);
    await conversation.save();

    return res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: {
        conversationId: conversation.id,
        message: newMessage,
      },
    });

  } catch (error) {
    console.error('Send message error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to send message',
    });
  }
});

app.get(
  '/api/messages/conversations',
  authenticateToken,
  async (req, res) => {
    try {
      const items = await Conversation.find({
        participants: req.user.userId,
      }).sort({ updatedAt: -1 }).lean();

      const data = items.map((item) => ({
        id: item.id,
        propertyId: item.propertyId,
        propertyTitle: item.propertyTitle,
        lastMessage: item.messages[item.messages.length - 1] || null,
        messageCount: item.messages.length,
      }));

      return res.json({
        success: true,
        count: data.length,
        data,
      });

    } catch (error) {
      console.error('Get conversations error:', error);

      return res.status(500).json({
        success: false,
        message: 'Unable to load conversations',
      });
    }
  }
);

app.get(
  '/api/messages/:conversationId',
  authenticateToken,
  async (req, res) => {
    try {
      const conversation = await Conversation.findOne({
        id: req.params.conversationId,
      }).lean();

      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: 'Conversation not found',
        });
      }

      if (!conversation.participants.includes(req.user.userId)) {
        return res.status(403).json({
          success: false,
          message: 'You cannot access this conversation',
        });
      }

      return res.json({
        success: true,
        data: conversation,
      });

    } catch (error) {
      console.error('Get conversation error:', error);

      return res.status(500).json({
        success: false,
        message: 'Unable to load conversation',
      });
    }
  }
);

app.post(
  '/api/messages/:conversationId/reply',
  authenticateToken,
  async (req, res) => {
    try {
      const { message } = req.body;

      if (!message || !String(message).trim()) {
        return res.status(400).json({
          success: false,
          message: 'Message cannot be empty',
        });
      }

      const conversation = await Conversation.findOne({
        id: req.params.conversationId,
      });

      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: 'Conversation not found',
        });
      }

      const senderId = req.user.userId;

      if (!conversation.participants.includes(senderId)) {
        return res.status(403).json({
          success: false,
          message: 'You cannot reply to this conversation',
        });
      }

      const receiverId = conversation.participants.find(
        (id) => id !== senderId
      );

      const sender = await User.findOne({
        id: senderId,
      });

      if (!sender) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      const newMessage = {
        id: await nextSequence('message'),
        senderId,
        senderName: sender.name,
        receiverId,
        message: String(message).trim(),
        createdAt: new Date().toISOString(),
      };

      conversation.messages.push(newMessage);
      await conversation.save();

      return res.status(201).json({
        success: true,
        message: 'Reply sent successfully',
        data: newMessage,
      });

    } catch (error) {
      console.error('Reply error:', error);

      return res.status(500).json({
        success: false,
        message: 'Unable to send reply',
      });
    }
  }
);

// =====================================================
// LIVEKIT CALLS
// Invitations remain in memory for this MVP.
// =====================================================

const callInvitations = new Map();

app.post('/api/calls/invite', (req, res) => {
  const {
    roomName,
    callerIdentity,
    receiverIdentity,
    mode,
  } = req.body;

  if (!roomName || !callerIdentity || !receiverIdentity) {
    return res.status(400).json({
      success: false,
      message: 'Missing call details',
    });
  }

  if (
    !/^[a-zA-Z0-9_-]{1,100}$/.test(roomName) ||
    !/^[a-zA-Z0-9_-]{1,100}$/.test(callerIdentity) ||
    !/^[a-zA-Z0-9_-]{1,100}$/.test(receiverIdentity) ||
    !['audio', 'video'].includes(mode)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Invalid call details',
    });
  }

  const callId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const invitation = {
    callId,
    roomName,
    callerIdentity,
    receiverIdentity,
    mode,
    status: 'ringing',
    createdAt: Date.now(),
  };

  callInvitations.set(callId, invitation);

  return res.status(201).json({
    success: true,
    invitation,
  });
});

app.get('/api/calls/incoming/:identity', (req, res) => {
  const incoming = [...callInvitations.values()].filter(
    (call) =>
      call.receiverIdentity === req.params.identity &&
      call.status === 'ringing' &&
      Date.now() - call.createdAt < 60000
  );

  return res.json({
    success: true,
    data: incoming,
  });
});

app.post('/api/calls/:callId/respond', (req, res) => {
  const { action } = req.body;
  const invitation = callInvitations.get(req.params.callId);

  if (!invitation) {
    return res.status(404).json({
      success: false,
      message: 'Call invitation not found',
    });
  }

  if (!['accept', 'reject'].includes(action)) {
    return res.status(400).json({
      success: false,
      message: 'Action must be accept or reject',
    });
  }

  if (invitation.status !== 'ringing') {
    return res.status(409).json({
      success: false,
      message: 'Call is no longer ringing',
    });
  }

  invitation.status = action === 'accept' ? 'accepted' : 'rejected';

  return res.json({
    success: true,
    data: invitation,
  });
});

app.get('/api/calls/:callId/status', (req, res) => {
  const invitation = callInvitations.get(req.params.callId);

  if (!invitation) {
    return res.status(404).json({
      success: false,
      message: 'Call invitation not found',
    });
  }

  return res.json({
    success: true,
    status: invitation.status,
  });
});

app.post('/api/calls/token', async (req, res) => {
  try {
    const { roomName, participantIdentity } = req.body;

    if (!roomName || !participantIdentity) {
      return res.status(400).json({
        success: false,
        message: 'roomName and participantIdentity are required',
      });
    }

    if (
      !/^[a-zA-Z0-9_-]{1,100}$/.test(roomName) ||
      !/^[a-zA-Z0-9_-]{1,100}$/.test(participantIdentity)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid room name or participant identity',
      });
    }

    const {
      LIVEKIT_API_KEY,
      LIVEKIT_API_SECRET,
      LIVEKIT_URL,
    } = process.env;

    if (!LIVEKIT_API_KEY || !LIVEKIT_API_SECRET || !LIVEKIT_URL) {
      return res.status(500).json({
        success: false,
        message: 'LiveKit configuration is missing',
      });
    }

    const accessToken = new AccessToken(
      LIVEKIT_API_KEY,
      LIVEKIT_API_SECRET,
      {
        identity: participantIdentity,
        ttl: '10m',
      }
    );

    accessToken.addGrant({
      roomJoin: true,
      room: roomName,
      canPublish: true,
      canSubscribe: true,
    });

    const token = await accessToken.toJwt();

    return res.json({
      success: true,
      serverUrl: LIVEKIT_URL,
      token,
    });

  } catch (error) {
    console.error('LiveKit token error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to generate call token',
    });
  }
});

// =====================================================
// HEALTH CHECK
// =====================================================

app.get('/api/health', (req, res) => {
  return res.json({
    success: true,
    message: 'LandConnect API running',
    database: mongoose.connection.readyState === 1
      ? 'connected'
      : 'disconnected',
  });
});

// =====================================================
// SEED INITIAL SAMPLE PROPERTIES
// =====================================================

async function seedInitialProperties() {
  const count = await Property.countDocuments();

  if (count === 0) {
    await Property.insertMany([
      {
        id: 1,
        title: 'Premium Residential Plot',
        location: 'Whitefield, Bangalore',
        price: 4500000,
        area: '1200 sq.ft',
        type: 'Residential',
        description: 'Premium residential plot in a growing location.',
        ownerId: null,
      },
      {
        id: 2,
        title: 'Agricultural Land',
        location: 'Mysore, Karnataka',
        price: 2800000,
        area: '1 Acre',
        type: 'Agricultural',
        description: 'Agricultural land with road access.',
        ownerId: null,
      },
      {
        id: 3,
        title: 'Commercial Land',
        location: 'Electronic City, Bangalore',
        price: 7500000,
        area: '2400 sq.ft',
        type: 'Commercial',
        description: 'Commercial land suitable for development.',
        ownerId: null,
      },
    ]);
  }

  const highest = await Property.findOne()
    .sort({ id: -1 })
    .lean();

  if (highest) {
    await Counter.updateOne(
      { _id: 'property' },
      { $max: { seq: highest.id } },
      { upsert: true }
    );
  }
}

// =====================================================
// START SERVER AFTER DATABASE CONNECTION
// =====================================================

async function startServer() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is missing. Add it to backend/.env');
  }

  await mongoose.connect(process.env.MONGODB_URI);

  console.log('MongoDB connected successfully');

  await seedInitialProperties();

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LandConnect API running on port ${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Unable to start LandConnect API:', error.message);
  process.exit(1);
});
