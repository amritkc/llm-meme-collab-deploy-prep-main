const path = require('path');
const fs = require('fs').promises;
const { Router } = require('express');

const {
  USER_DATA_DIR,
  FILENAMES,
  OPEN_AI,
  IMAGES,
} = require('./constants');


const router = new Router();


router.get('/users/:participantId/tasks/:taskIndex/chats/messages', async (req, res) => {
  try {
    const { participantId, taskIndex } = req.params;
    const userDir = path.join(USER_DATA_DIR, participantId);
    const chatHistoryFilePath = path.join(userDir, FILENAMES.CHAT_HISTORY);

    const chatData = { };
    try {
      const fileContent = JSON.parse(await fs.readFile(chatHistoryFilePath));
      Object.assign(chatData, fileContent || { })
    } catch (err) {
      if (!err.code || err.code !== 'ENOENT') {
        throw err;
      }
    }

    const latest = req.query.latest != null;

    if (!chatData[taskIndex]) {
      return res.json([ ]);
      // return res.status(404).json({ error: 'Not chat found' });
    }

    if (chatData[taskIndex].history.length < 1) {
      return res.json([ ]);
      // return res.status(404).json({ message: 'No chat history found for this user.' });
    }

    if (latest) {
      return res.json(chatData[taskIndex].history[chatData[taskIndex].history.length - 1]);
    } else {
      return res.json(chatData[taskIndex].history.slice(chatData[taskIndex].history.length - 25));
    }
  } catch (err) {
    req.logger.error('Error while retrieving chat history.', err);
    return res.status(500).json({
      message: 'Error while retrieving chat history.',
    });
  }
});


router.post('/users/:participantId/tasks/:taskIndex/chats/messages', async (req, res) => {
  try {
    const { message, topic } = req.body;
    const { participantId, taskIndex } = req.params;

    // Use simpler Chat Completion API instead of Assistants
    const systemPrompt = `You are a helpful assistant that generates funny and creative meme captions. 
The user will describe a meme idea or scenario, and you should provide 1-3 funny caption suggestions.
Topic context: ${topic || 'general'}
Keep responses concise and funny.`;

    const response = await req.openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: message
        }
      ],
      temperature: 1,
      max_tokens: 500
    });

    const responseText = response.choices[0].message.content;
    
    req.logger.info(`OpenAI Response: ${responseText}`);
    res.json({ response: responseText });

  } catch (err) {
    req.logger.error('Error in chat endpoint:', err);
    res.status(500).json({ error: 'Failed to process request', details: err.message });
  }
});

/**
 * Clear the chat history. In actuality the history is not fully cleared
 * but copied to a backup file.
 */
router.delete('/users/:participantId/tasks/:taskIndex/chats/messages', async (req, res) => {
  try {
    const { participantId, taskIndex } = req.params;

    const userDir = path.join(USER_DATA_DIR, participantId);
    const chatHistoryFilePath = path.join(userDir, FILENAMES.CHAT_HISTORY);

    const chatData = { };
    try {
      const fileContent = JSON.parse(await fs.readFile(chatHistoryFilePath));
      Object.assign(chatData, fileContent || { })
    } catch (err) {
      if (!err.code || err.code !== 'ENOENT') {
        throw err;
      }
    }

    if (!chatData[taskIndex] || !chatData[taskIndex].history || chatData[taskIndex].history.length < 1) {
      return res.status(404).json({ message: 'No chat history found.' });
    }

    const latest = req.query.latest != null;

    const newChatHistory = latest ? chatData[taskIndex].history.slice(0, -1) : [ ];

    const backupFilePath = path.join(userDir, FILENAMES.CHAT_BACKUP());
    if (fs.existsSync(chatHistoryFilePath)) {
      await fs.copyFile(chatHistoryFilePath, backupFilePath);
    }

    chatData[taskIndex].history = newChatHistory;
    fs.writeFile(chatHistoryFilePath, JSON.stringify(chatData));

    res.status(200).json({ message: 'Chat history cleared successfully' });
  } catch (err) {
    req.logger.error('Error while clearing chat history.', err);
    return res.status(500).json({
      message: 'Error while clearing chat history.',
    });
  }
});


// Parse meme ideas from text into JSON format
router.post('/users/:participantId/tasks/:taskIndex/chats/json', async (req, res) => {
  try {
    const { message } = req.body;

    const systemPrompt = `You are a JSON formatter. Convert the meme ideas or captions provided by the user into valid JSON format.
Return ONLY a valid JSON object with this structure: {"memes": [{"text": "caption"}]}
Extract individual meme captions and create one entry for each.
Example input: "When you finally understand the meme, Me waiting for results"
Example output: {"memes": [{"text": "When you finally understand the meme"}, {"text": "Me waiting for results"}]}
If no valid meme ideas found, return {"memes": []}`;

    const response = await req.openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: systemPrompt
        },
        {
          role: 'user',
          content: message
        }
      ],
      temperature: 1,
      max_tokens: 500
    });

    const responseText = response.choices[0].message.content;
    
    req.logger.info(`JSON Parser Response: ${responseText}`);
    res.json({ response: responseText });

  } catch (err) {
    req.logger.error('Error in JSON parsing endpoint:', err);
    res.status(500).json({ error: 'Failed to parse ideas', details: err.message });
  }
});

module.exports = router;