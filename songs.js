const songs = Object.values({
    "1": {
      title: "ኮከበ ጋስጫ ",
      artist: "ልሳነ ሱራፊ",
      audio: "mezmur/kokebe gascha.m4a",
      lyrics: [
        ["ኮከበ ጋስጫ ብርሃና ለኢትዮጵያ(x፪)", "ፍቁረ ማርያም ወወልዳ ጊዮርጊስ ሐዋርያ(x፪)"],
      ]
    },
    "2": {
      title: "ጊዮርጊስ ቀርን",
      artist: "ልሳነ ሱራፊ",
      audio: "mezmur/giorgis qrn.m4a",
      lyrics: [
        ["ጊዮርጊስ ቀርን እንተ ትሰብክ ግዕዛነ(x፪)", "ቃለ ተግሳጽከ ያጠብብ አብዳነ ወሕገ አፉከ ይሴብሕ ጻድቃነ(x፪)"]
      ]
    },
    "3": {
      title: "ሱራፌልሃ",
      artist: "ልሳነ ሱራፊ",
      audio: "mezmur/surfelha.m4a",
      lyrics: [
        ["ሱራፌልሃ ትመስል ወአኮ(x፪) ብእሴ(x፪)", "ጊዮርጊስ ነቅዓ ቅዳሴ(፬)"]
      ]
    },
    "4": {
      title: "አፍቅረኒ",
      artist: "ልሳነ ሱራፊ",
      audio: "mezmur/Afkreni aba.m4a",
      lyrics: [
        ["አፍቅረኒ አባ ወባርከኒ ባርኮ(x፪)", "እስመ ኵሉ ያጠብብ ለዘተዓረኮ ወያደሉ ለዘተልዕኮ(x፪)"]
      ]
    },
    "5": {
      title: "ጊዮርጊስ መሰንቆ",
      artist: "ልሳነ ሱራፊ",
      audio: "mezmur/giorgis ftw.m4a",
      lyrics: [
        ["ጊዮርጊስ ፍትው ለቤተ ክርስቲያን መሰንቆ(x፪)", "ለድምፀ በዓልከ እንዘ ይጸንሖ ተዐውቆ(፬)"]
      ]
    },
    "6": {
      title: "ኦ አባ",
      artist: "ልሳነ ሱራፊ",
      audio: "mezmur/o aba.m4a",
      lyrics: [
        ["ኦ አባ ብፁዕ አንተ ወሠናይ ለከ(x፪)", "ወዓዲ ብፁዓን ኵሎሙ እለ ሥርግዋን በፍቅርከ(x፪)"]
      ]
    },
    "7": {
      title: "ፈለገ ግዮን ",
      artist: "ልሳነ ሱራፊ",
      audio: "mezmur/wekulu.m4a",
      lyrics: [
        ["ወኵሎ ምድረ ኢትዮጵያ ዘየዐውድ ፈለገ ግዮን(x፪)", "ጊዮርጊስ አውታረ አርጋኖን(፬)"]
      ]
    },
    "8": {
      title: "አርጋኖነ ድንግል",
      artist: "ልሳነ ሱራፊ",
      audio: "mezmur/arganone dngl.m4a",
      lyrics: [
        ["ጊዮርጊስ አርጋኖነ ድንግል ብርሃን(x፪)", "በፍሥሓ ትብለከ ቤተክርስቲያን እንዚራ ከናፍርየ ወይን(x፪)"]
      ]
    },
    "9": {
      title: "ኮከበ ሰግላ",
      artist: "ልሳነ ሱራፊ",
      audio: "mezmur/kokebe segla.m4a",
      lyrics: [
        ["ጊዮርጊስ ኮከበ ሰግላ ብርሃነ ኢትዮጵያ ዘታስደለድላ(x፪)", "ዘመራሕከነ ኀበ ቤተልሔም ዘይሁዳ ሰብአ ኢትዮጵያ ከመ ናብጽሕ ጋዳ(x፪)"]
      ]
    },
    "10": {
      title: "ጊዮርጊስ አጥቀጥከ",
      artist: "ልሳነ ሱራፊ",
      audio: "",
      lyrics: [
        ["ጊዮርጊስ አጥቀጥከ አርእስቲሁ ለከይሲ ማዕከለ ሥርናይ ክርዳዲሁ ዘበቈለ(x፪) ", "ወወሀብኮሙ ሲሳዮሙ ለሕዝበ ኢትዮጵያ ወንጌለ(x፪)"]
      ]
    },
    "11": {
      title: "ጸሐፌ ትዕዛዝ",
      artist: "ልሳነ ሱራፊ",
      audio: "mezmur/tsehfe tzaz.m4a",
      lyrics: [
        ["ጸሐፌ ትዕዛዝ ጊዮርጊስ እንዘ ታስተፋጥን አእዳዊከ ክልኤተ(x፪)", "ፍቁረ ማርያም ድንግል ወብፁዕ አንተ(x፪)"]
      ]
    },
    "12": {
      title: "ሶበ ትዘብጥ",
      artist: "ልሳነ ሱራፊ",
      audio: "mezmur/sobe zebt.m4a",
      lyrics: [
        ["ሶበ ትዘብጥ በዜማ አርጋኖነ ስብሐት መዝሙራ(x፪)", "ማርያም ትትፌሳሕ ወይትሐሰይ በኵራ(x፪)"]
      ]
    },
    "13": {
      title: "ያሬድ ወጠነ",
      artist: "ልሳነ ሱራፊ",
      audio: "mezmur/yared wetene.m4a",
      lyrics: [
        ["ያሬድ ወጠነ ማሕሌተ ሰናይ ዘምሮ(x፪)", "ጊዮርጊስሃ ተለወ በአንክሮ(፬)"]
      ]
    }
    
  });