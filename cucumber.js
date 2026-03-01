module.exports = {
  default: {
    requireModule: ["ts-node/register"],
    require: ["allure-cucumberjs", "features/**/*.ts"],
    format: ["progress", "allure-cucumberjs/reporter"],
    formatOptions: {
      resultsDir: "allure-results"
    },
    timeout: 60000
  }
};
