const axios = require('axios');

async function fetchQuestions(amount = 10, category = '', timeLimit = 15) {
  try {
    let url = `https://opentdb.com/api.php?amount=${amount}&type=multiple`;
    if (category) {
      url += `&category=${category}`;
    }
    
    const response = await axios.get(url);
    if (response.data.response_code !== 0) {
      throw new Error('Failed to fetch questions');
    }

    // Format questions
    return response.data.results.map(q => {
      // Decode HTML entities
      const decode = (str) => {
        return str.replace(/&quot;/g, '"')
                  .replace(/&#039;/g, "'")
                  .replace(/&amp;/g, '&')
                  .replace(/&lt;/g, '<')
                  .replace(/&gt;/g, '>');
      };

      const options = [...q.incorrect_answers.map(decode), decode(q.correct_answer)];
      // Shuffle options
      options.sort(() => Math.random() - 0.5);

      return {
        question: decode(q.question),
        correctAnswer: decode(q.correct_answer),
        options: options,
        timeLimit: timeLimit
      };
    });
  } catch (error) {
    console.error("Error fetching questions:", error);
    return [];
  }
}

module.exports = { fetchQuestions };
