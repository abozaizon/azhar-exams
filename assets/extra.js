(function () {
  window.AzharExtraHelpers = {
    getMistakes: function () {
      return (typeof EXTRA_DATA !== "undefined" && Array.isArray(EXTRA_DATA.commonMistakes))
        ? EXTRA_DATA.commonMistakes
        : [];
    },
    getMatchingPairs: function () {
      return (typeof EXTRA_DATA !== "undefined" && Array.isArray(EXTRA_DATA.matchingPairs))
        ? EXTRA_DATA.matchingPairs
        : [];
    }
  };
})();
