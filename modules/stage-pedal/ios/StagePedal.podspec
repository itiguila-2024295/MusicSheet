Pod::Spec.new do |s|
  s.name = 'StagePedal'
  s.version = '0.1.0'
  s.summary = 'Foreground pedal navigation for Cancionero'
  s.description = s.summary
  s.license = { :type => 'MIT' }
  s.author = 'Cancionero'
  s.homepage = 'https://expo.dev'
  s.platforms = { :ios => '16.4' }
  s.swift_version = '5.9'
  s.source = { :git => '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
end
