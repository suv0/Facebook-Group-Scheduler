// AI-powered group categorization service
// This is a simplified version - you can enhance it with actual AI services

const categorizeGroupsWithAI = async (groups) => {
  // Define category keywords
  const categoryKeywords = {
    'Photography': [
      'photo', 'photography', 'camera', 'lens', 'shot', 'capture', 'portrait', 
      'landscape', 'wedding', 'street photography', 'nature photography'
    ],
    'Business': [
      'business', 'entrepreneur', 'startup', 'marketing', 'sales', 'networking',
      'finance', 'investment', 'corporate', 'professional', 'commerce'
    ],
    'Technology': [
      'tech', 'technology', 'programming', 'developer', 'software', 'coding',
      'web development', 'mobile app', 'artificial intelligence', 'AI', 'ML'
    ],
    'Travel': [
      'travel', 'tourism', 'vacation', 'adventure', 'backpacking', 'explore',
      'destination', 'trip', 'journey', 'wanderlust'
    ],
    'Health & Fitness': [
      'fitness', 'health', 'gym', 'workout', 'nutrition', 'wellness', 'yoga',
      'running', 'bodybuilding', 'diet', 'exercise'
    ],
    'Education': [
      'education', 'learning', 'student', 'university', 'college', 'course',
      'training', 'skill', 'knowledge', 'academic'
    ],
    'Food & Cooking': [
      'food', 'cooking', 'recipe', 'chef', 'cuisine', 'restaurant', 'baking',
      'culinary', 'kitchen', 'meal'
    ],
    'Art & Design': [
      'art', 'design', 'creative', 'artist', 'graphic', 'illustration', 'drawing',
      'painting', 'digital art', 'artwork'
    ],
    'Music': [
      'music', 'musician', 'band', 'song', 'concert', 'guitar', 'piano',
      'singing', 'audio', 'recording'
    ],
    'Sports': [
      'sports', 'football', 'basketball', 'soccer', 'tennis', 'baseball',
      'athletic', 'team', 'league', 'competition'
    ],
    'Gaming': [
      'gaming', 'games', 'gamer', 'esports', 'video games', 'pc gaming',
      'console', 'mobile games', 'streaming'
    ],
    'Lifestyle': [
      'lifestyle', 'fashion', 'beauty', 'home', 'family', 'parenting',
      'relationships', 'personal', 'daily life'
    ]
  };

  const categorizedGroups = groups.map(group => {
    const groupText = `${group.name} ${group.description || ''}`.toLowerCase();
    
    let bestCategory = 'Other';
    let highestScore = 0;

    // Score each category based on keyword matches
    Object.entries(categoryKeywords).forEach(([category, keywords]) => {
      let score = 0;
      
      keywords.forEach(keyword => {
        if (groupText.includes(keyword.toLowerCase())) {
          // Weight longer keywords higher
          score += keyword.split(' ').length;
        }
      });

      if (score > highestScore) {
        highestScore = score;
        bestCategory = category;
      }
    });

    return {
      ...group,
      suggestedCategory: highestScore > 0 ? bestCategory : null,
      confidence: Math.min(highestScore / 3, 1) // Normalize confidence score
    };
  });

  return categorizedGroups;
};

// Alternative: Use a more sophisticated approach with NLP
const categorizeWithNLP = async (groups) => {
  // This could integrate with services like:
  // - OpenAI GPT API
  // - Google Cloud Natural Language API
  // - AWS Comprehend
  // - Hugging Face Transformers
  
  // For now, return the keyword-based categorization
  return categorizeGroupsWithAI(groups);
};

// Get category suggestions based on existing groups
const suggestCategories = async (groups) => {
  const categories = new Set();
  
  for (const group of groups) {
    const categorized = await categorizeGroupsWithAI([group]);
    if (categorized[0].suggestedCategory) {
      categories.add(categorized[0].suggestedCategory);
    }
  }
  
  return Array.from(categories).map(name => ({
    name,
    color: getCategoryColor(name),
    isAuto: true
  }));
};

const getCategoryColor = (categoryName) => {
  const colors = {
    'Photography': '#FF6B6B',
    'Business': '#4ECDC4',
    'Technology': '#45B7D1',
    'Travel': '#F7DC6F',
    'Health & Fitness': '#BB8FCE',
    'Education': '#82E0AA',
    'Food & Cooking': '#F8C471',
    'Art & Design': '#F1948A',
    'Music': '#85C1E9',
    'Sports': '#58D68D',
    'Gaming': '#AF7AC5',
    'Lifestyle': '#F8D7DA'
  };
  
  return colors[categoryName] || '#1976d2';
};

module.exports = {
  categorizeGroupsWithAI,
  categorizeWithNLP,
  suggestCategories,
  getCategoryColor
};
