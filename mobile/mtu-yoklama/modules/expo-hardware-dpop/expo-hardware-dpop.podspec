require 'json'

package = JSON.parse(File.read(File.join(__dir__, 'package.json')))

Pod::Spec.new do |s|
  s.name           = 'expo-hardware-dpop'
  s.version        = package['version']
  s.summary        = package['description']
  s.license        = package['license']
  s.homepage       = package['homepage']
  s.platforms      = { :ios => '15.1' }
  s.swift_versions = ['5.4']
  s.source         = { git: '' }
  s.source_files   = 'ios/**/*.{h,m,mm,swift}'

  s.dependency 'ExpoModulesCore'
end
