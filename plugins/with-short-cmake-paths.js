const { withAppBuildGradle, withProjectBuildGradle } = require('expo/config-plugins');

// Hash long C++ object paths before Windows' legacy Ninja path limit is reached.
const marker = '// Cancionero: keep generated C++ object paths short on Windows.';
module.exports = function withShortCmakePaths(config) {
  config = withProjectBuildGradle(config, (result) => {
    if (!result.modResults.contents.includes("// Cancionero native library paths")) result.modResults.contents += libraryPaths;
    return result;
  });
  return withAppBuildGradle(config, (result) => {
    if (result.modResults.language === 'groovy' && !result.modResults.contents.includes(marker)) {
      result.modResults.contents += `\n${marker}\nandroid {\n  externalNativeBuild {\n    cmake {\n      buildStagingDirectory file("$rootDir/../.cxx")\n    }\n  }\n  defaultConfig {\n    externalNativeBuild {\n      cmake {\n        arguments "-DCMAKE_OBJECT_PATH_MAX=240"\n      }\n    }\n  }\n}\n`;
    }
    return result;
  });
};

const libraryPaths = "\n// Cancionero native library paths\nsubprojects { project ->\n  project.plugins.withId(\"com.android.library\") {\n    project.android {\n      externalNativeBuild { cmake { buildStagingDirectory file(\"$rootDir/../.cxx/\" + project.name) } }\n      defaultConfig { externalNativeBuild { cmake { arguments \"-DCMAKE_OBJECT_PATH_MAX=240\" } } }\n    }\n  }\n}\n";
