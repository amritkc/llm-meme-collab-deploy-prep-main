import React, { useState, useEffect, useCallback } from "react";
import "./Home.css";
import ChatBox from './components/ChatBox';
import IdeaListComponent from './components/IdeaListComponent';
import EditableIdeaListComponent from './components/EditableIdeaListComponent';
import TaskComponent from './components/TaskComponent';
import { useUser } from './UserContext';
import { useFetcher, useNavigate } from "react-router-dom";
import {
  API_URL_OPENAI,
  API_URL_JSON_ASSISTANT,
  API_BASE_URL,
  TIMER_DURATIONS,
} from "./constants";
import Timer from "./components/Timer";


const Home = ({ ideas, setIdeas, task, setTask }) => {
  const navigate = useNavigate();
  const { userId } = useUser();

  const [ primaryChatHistory, setPrimaryChatHistory ] = useState([ ]);
  const [ chatInputValue, setChatInputValue ] = useState("");
  const [ chatError, setChatError ] = useState("");
  const [ chatLoading, setChatLoading ] = useState(false);

  const [auxiliaryChatHistory, setAuxiliaryChatHistory] = useState([ ]);
  const [auxiliaryError, setAuxiliaryError] = useState("");

  const [ideasLoading, setIdeasLoading] = useState(false);

  const [isDisabled, setIsDisabled] = useState(false);

  const [isTimerActive, setIsTimerActive] = useState(true);
  const [ minTimeReached, setMinTimeReached ] = useState(false);


  useEffect(() => {
    if (!userId) {
      return navigate('/');
    }
  }, [ userId, navigate ]);


  useEffect(() => {
    const fetchChatHistory = async () => {
      if (!userId || !task) {
        return;
      }

      // Dummy chat history
      const dummyChatHistory = [];
      setPrimaryChatHistory(dummyChatHistory);
    };

    fetchChatHistory();
  }, [ setPrimaryChatHistory, navigate, userId, task ]);

  useEffect(() => {
    const fetchIdeas = async () => {
      if (!userId || !task) {
        return;
      }

      // Dummy ideas
      const dummyIdeas = [];
      setIdeas(dummyIdeas);
    };

    fetchIdeas();
  }, [ setIdeas, navigate, userId, task ]);


  useEffect(() => {
    const fetchTask = async () => {
      if (!userId) {
        return;
      }

      // Dummy task
      const dummyTask = {
        index: 0,
        topic: 'Work',
        image: {
          id: 0,
          openAIId: 'file-c1xfJ3bjdbjh2aZEYNOy3Xlo',
          url: '/meme-templates/baby.jpg',
          alt: 'Baby meme template'
        },
        completed: false,
        isBaseline: true,
        description: [
          { text: 'Please come up with as many funny or interesting captions for the picture above.' },
          { text: 'The captions you create should be about the topic of work.', highlight: true },
          { text: 'Use the list on the right to record all your ideas.' },
          { text: 'Please use 4-5 minutes to come up with as many ideas as possible.' }
        ],
        timers: {
          generateIdeas: Number(new Date()) + TIMER_DURATIONS.GENERATE_IDEAS,
          pickFavorites: null,
          generateImages: null,
        },
      };

      setTask(dummyTask);
      console.log("Using dummy task:", dummyTask);
    };
    
    fetchTask();
  }, [ userId, navigate, setTask ]);

  useEffect(() => {
    if (!task) {
      return;
    }
    setIsTimerActive(true);
    setIsDisabled(false);
    setMinTimeReached(true); // Allow next step immediately
  }, [ task ])


  const handleTimeout = () => {
    setTimeout(() => setIsTimerActive(false), 100);
    setTimeout(() => setIsDisabled(true), 100);
  };

  const promptLLM = async (value, setValue, setChatHistory, setError, setChatLoading) => {
    setAuxiliaryError('');

    if (!value) {
      return setAuxiliaryError('Please enter a message first!');
    }

    try {
      setChatLoading(true);
      
      // Call your backend API with the user message
      const options = {
        method: "POST",
        body: JSON.stringify({ message: value, userId, topic: task.topic }),
        headers: {
          "Content-Type": "application/json",
        },
      };

      // Call backend endpoint for chat
      const res = await fetch(`${API_BASE_URL}/users/${userId}/tasks/${task.index}/chats/messages`, options);
      
      if (!res.ok) {
        throw new Error(`Failed to get response, status: ${res.status}`);
      }

      const data = await res.json();
      const assistantResponse = data.response || data.message || "I couldn't generate a response.";
      const newChatEntry = { message: value, response: assistantResponse };
      setChatHistory((prevChatHistory) => [ ...prevChatHistory, newChatEntry ]);
      setValue('');

      // Parse the response to extract meme ideas
      setTimeout(async () => {
        try {
          setIdeasLoading(true);
          
          // Call JSON parsing endpoint
          const jsonAssistantOptions = {
            method: "POST",
            body: JSON.stringify({ message: assistantResponse }),
            headers: {
              "Content-Type": "application/json",
            },
          };

          const resJsonAssistant = await fetch(`${API_BASE_URL}/users/${userId}/tasks/${task.index}/chats/json`, jsonAssistantOptions);

          if (!resJsonAssistant.ok) {
            console.error(`Failed to parse ideas, status: ${resJsonAssistant.status}`);
            // Still add the response even if parsing fails
            setAuxiliaryError('Ideas could not be parsed.');
            return;
          }

          const dataJsonAssistant = await resJsonAssistant.json();
          const responseText = dataJsonAssistant.response || dataJsonAssistant.message || "{}";
          
          try {
            const parsedIdea = JSON.parse(responseText);

            if (parsedIdea && parsedIdea.memes && Array.isArray(parsedIdea.memes)) {
              const newIdeas = parsedIdea.memes.map(meme => ({
                text: meme.text,
                time: new Date().toLocaleString(),
                liked: false,
                id: 'idea-' + Math.random().toString(36).substr(2, 9)
              }));

              setIdeas(prevIdeas => [...prevIdeas, ...newIdeas]);
            }
          } catch (parseErr) {
            console.error('Error parsing JSON response:', parseErr);
            // Try to extract text from response if JSON parsing fails
            const memeText = responseText.replace(/[{}"\[\]]/g, '');
            if (memeText.trim()) {
              const newIdea = {
                text: memeText,
                time: new Date().toLocaleString(),
                liked: false,
                id: 'idea-' + Math.random().toString(36).substr(2, 9)
              };
              setIdeas(prevIdeas => [...prevIdeas, newIdea]);
            }
          }

        } catch (err) {
          console.error(err);
          setAuxiliaryError(`Failed to analyze text: ${err.message}`);
        } finally {
          setIdeasLoading(false);
        }
      }, 1000);

    } catch (err) {
      console.error(err);
      setError(`Error: ${err.message}`);
    } finally {
      setChatLoading(false);
    }
  };

  // const handleLogout = async () => {
  //   try {
  //     await fetch('http://localhost:8000/clearAllData', {
  //       method: 'POST',
  //       headers: {
  //         'Content-Type': 'application/json',
  //       },
  //       body: JSON.stringify({ userId }),
  //     });

  //     // 清空前端的状态
  //     setChatHistory1([]);
  //     setChatHistory2([]);
  //     setIdeas([]);
  //     setThreadId1(null);
  //     setThreadId2(null);
  //     setUserId(null);

  //     const taskTypes = ['task1', 'task2', 'task3']; // 假设你有这三个任务类型

  //     taskTypes.forEach(type => {
  //       localStorage.removeItem(`${type}_timerEndTime`);
  //       localStorage.removeItem(`${type}_isDisabled`);
  //     });

  //     navigate("/");
  //   } catch (error) {
  //     console.error('Error logging out:', error);
  //   }
  // };


  const handleNextStep = () => {
    if (!task.timers.pickFavorites) {
      task.timers.pickFavorites = Number(new Date()) + TIMER_DURATIONS.PICK_FAVORITES;
      setTask(task);
    }

    setIsTimerActive(false);
    navigate(`/memes/ideas`, { state: { task, ideas, userId } });
  };

  const handleTick = (timeRemaining) => {
    // Allow next step after minimum time has elapsed
    const elapsedTime = TIMER_DURATIONS.GENERATE_IDEAS - timeRemaining;
    setMinTimeReached(elapsedTime >= TIMER_DURATIONS.GENERATE_IDEAS_MIN);
  };

  return (
    <div className="app">

      { (!isTimerActive && ideas.length < 3) ?
        <p className="warn">You have created fewer than three captions in the scheduled five minutes. Please contact us directly if you wish to still participate in this study.</p>
      : <></> }

      <div>
        <div className="box leftbox">
          <TaskComponent task={task} />
        </div>

        {
          task &&
          <div className="box midbox">
            <ChatBox
              chatHistory={primaryChatHistory}
              value={chatInputValue}
              setValue={setChatInputValue}
              processPrompt={() => promptLLM(chatInputValue, setChatInputValue, setPrimaryChatHistory, setChatError, setChatLoading)}
              loading={chatLoading}
              error={chatError}
              setError={setChatError}
              disabled={chatLoading || isDisabled}  // 禁用发送按钮
            />
          </div>
        }

            {/*
            <div style={{ display: 'none' }} className="box">
              <DisplayChatBox
                chatHistory={auxiliaryChatHistory}
                loading={ideasLoading}
                error={auxiliaryError}
                setError={setAuxiliaryError}
              />
            </div> */}

        <div className="box midbox">
          {
            task && task.isBaseline ?
            <EditableIdeaListComponent
              userId={userId}
              task={task}
              ideas={ideas}
              setIdeas={setIdeas}
              disabled={isDisabled}
            /> :
            <IdeaListComponent userId={userId} ideas={ideas} task={task} setIdeas={setIdeas} disabled={isDisabled} loading={ideasLoading} />
          }
        </div>
      </div>
      <Timer
        endTime={task && task.timers && task.timers.generateIdeas}
        running={isTimerActive}
        onTick={handleTick}
        onTimeout={handleTimeout}
      />
      <div className="navigation">
        <button className="next-button btn" disabled={false} onClick={handleNextStep}>Next Step</button>
      </div>
    </div>
  );

};

export default Home;