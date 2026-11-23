const { withAppBuildGradle } = require('expo/config-plugins');

// Hash long C++ object paths before Windows' legacy Ninja path limit is reached.
const marker = '// Cancionero: keep generated C++ object paths short on Windows.';
module.exports = function withShortCmakePaths(config) {
  return withAppBuildGradle(config, (result) => {
    if (result.modResults.language === 'groovy' && !result.modResults.contents.includes(marker)) {
      result.modResults.contents += `\n${marker}\nandroid {\n  externalNativeBuild {\n    cmake {\n      buildStagingDirectory file("$rootDir/../.cxx")\n    }\n  }\n  defaultConfig {\n    externalNativeBuild {\n      cmake {\n        arguments "-DCMAKE_OBJECT_PATH_MAX=240"\n      }\n    }\n  }\n}\n`;
    }
    return result;
  });
};
